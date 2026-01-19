-- ====================================================
-- OWNERSHIP LINKING & REFERRAL FRAMEWORK
-- ====================================================

-- Create reference types enum
CREATE TYPE public.reference_type AS ENUM (
  'existing_client',
  'employee',
  'channel_partner',
  'vendor',
  'friend_personal',
  'marketing_campaign',
  'other'
);

-- Create a table to store configurable reference types
CREATE TABLE public.reference_type_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_label TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS on reference_type_config
ALTER TABLE public.reference_type_config ENABLE ROW LEVEL SECURITY;

-- RLS policies for reference_type_config
CREATE POLICY "Admin can manage reference types"
  ON public.reference_type_config FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "All authenticated can view reference types"
  ON public.reference_type_config FOR SELECT
  USING (true);

-- Insert default reference types
INSERT INTO public.reference_type_config (name, display_label, display_order) VALUES
  ('existing_client', 'Existing Client', 1),
  ('employee', 'Employee', 2),
  ('channel_partner', 'Channel Partner', 3),
  ('vendor', 'Vendor', 4),
  ('friend_personal', 'Friend / Personal', 5),
  ('marketing_campaign', 'Marketing Campaign', 6),
  ('other', 'Other', 99);

-- ====================================================
-- ADD OWNERSHIP FIELDS TO LEADS TABLE
-- ====================================================

-- Add ownership fields to leads
ALTER TABLE public.leads 
  ADD COLUMN IF NOT EXISTS created_by UUID,
  ADD COLUMN IF NOT EXISTS secondary_user_id UUID,
  ADD COLUMN IF NOT EXISTS secondary_user_access TEXT DEFAULT 'read';

-- Add reference fields to leads
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS reference_type TEXT,
  ADD COLUMN IF NOT EXISTS reference_name TEXT,
  ADD COLUMN IF NOT EXISTS reference_mobile TEXT,
  ADD COLUMN IF NOT EXISTS reference_email TEXT,
  ADD COLUMN IF NOT EXISTS reference_company TEXT,
  ADD COLUMN IF NOT EXISTS internal_referrer_id UUID,
  ADD COLUMN IF NOT EXISTS reference_notes TEXT;

-- ====================================================
-- ADD OWNERSHIP FIELDS TO CLOSURES TABLE
-- ====================================================

-- Add ownership fields to closures
ALTER TABLE public.closures 
  ADD COLUMN IF NOT EXISTS created_by UUID,
  ADD COLUMN IF NOT EXISTS secondary_user_id UUID,
  ADD COLUMN IF NOT EXISTS secondary_user_access TEXT DEFAULT 'read',
  ADD COLUMN IF NOT EXISTS delivery_owner_id UUID;

-- Add reference fields to closures
ALTER TABLE public.closures
  ADD COLUMN IF NOT EXISTS reference_type TEXT,
  ADD COLUMN IF NOT EXISTS reference_name TEXT,
  ADD COLUMN IF NOT EXISTS reference_mobile TEXT,
  ADD COLUMN IF NOT EXISTS reference_email TEXT,
  ADD COLUMN IF NOT EXISTS reference_company TEXT,
  ADD COLUMN IF NOT EXISTS internal_referrer_id UUID,
  ADD COLUMN IF NOT EXISTS reference_notes TEXT,
  ADD COLUMN IF NOT EXISTS referral_source_id UUID,
  ADD COLUMN IF NOT EXISTS referral_type TEXT;

-- ====================================================
-- CREATE OWNERSHIP CHANGE LOG
-- ====================================================

CREATE TABLE public.ownership_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'lead' or 'closure'
  entity_id UUID NOT NULL,
  change_type TEXT NOT NULL, -- 'assignment', 'secondary_user', 'delivery_owner', 'reference'
  old_user_id UUID,
  new_user_id UUID,
  old_value JSONB,
  new_value JSONB,
  changed_by UUID NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.ownership_change_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for ownership change logs
CREATE POLICY "Admin can view all ownership changes"
  ON public.ownership_change_logs FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can create ownership logs"
  ON public.ownership_change_logs FOR INSERT
  WITH CHECK (true);

-- ====================================================
-- CREATE REFERENCE TRACKING TABLE (For Reporting)
-- ====================================================

CREATE TABLE public.reference_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_type TEXT NOT NULL,
  reference_name TEXT,
  reference_mobile TEXT,
  reference_email TEXT,
  reference_company TEXT,
  internal_referrer_id UUID,
  leads_count INTEGER DEFAULT 0,
  deals_count INTEGER DEFAULT 0,
  total_revenue NUMERIC DEFAULT 0,
  conversion_rate NUMERIC DEFAULT 0,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.reference_tracking ENABLE ROW LEVEL SECURITY;

-- RLS policies for reference tracking
CREATE POLICY "Admin can manage reference tracking"
  ON public.reference_tracking FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "All authenticated can view reference tracking"
  ON public.reference_tracking FOR SELECT
  USING (true);

-- ====================================================
-- ADD REFERENCE TO DAILY_CALL_LOGS FOR CONVERSION
-- ====================================================

ALTER TABLE public.daily_call_logs
  ADD COLUMN IF NOT EXISTS reference_type TEXT,
  ADD COLUMN IF NOT EXISTS reference_name TEXT,
  ADD COLUMN IF NOT EXISTS reference_mobile TEXT,
  ADD COLUMN IF NOT EXISTS reference_email TEXT,
  ADD COLUMN IF NOT EXISTS reference_company TEXT,
  ADD COLUMN IF NOT EXISTS internal_referrer_id UUID,
  ADD COLUMN IF NOT EXISTS reference_notes TEXT;

-- ====================================================
-- CREATE FUNCTIONS FOR OWNERSHIP MANAGEMENT
-- ====================================================

-- Function to log ownership changes
CREATE OR REPLACE FUNCTION public.log_ownership_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Log sales executive assignment change for leads
  IF TG_TABLE_NAME = 'leads' AND 
     OLD.sales_executive_id IS DISTINCT FROM NEW.sales_executive_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('lead', NEW.id, 'assignment', OLD.sales_executive_id, NEW.sales_executive_id, auth.uid());
  END IF;

  -- Log secondary user change for leads
  IF TG_TABLE_NAME = 'leads' AND 
     OLD.secondary_user_id IS DISTINCT FROM NEW.secondary_user_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('lead', NEW.id, 'secondary_user', OLD.secondary_user_id, NEW.secondary_user_id, auth.uid());
  END IF;

  -- Log sales executive assignment change for closures
  IF TG_TABLE_NAME = 'closures' AND 
     OLD.sales_executive_id IS DISTINCT FROM NEW.sales_executive_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('closure', NEW.id, 'assignment', OLD.sales_executive_id, NEW.sales_executive_id, auth.uid());
  END IF;

  -- Log secondary user change for closures
  IF TG_TABLE_NAME = 'closures' AND 
     OLD.secondary_user_id IS DISTINCT FROM NEW.secondary_user_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('closure', NEW.id, 'secondary_user', OLD.secondary_user_id, NEW.secondary_user_id, auth.uid());
  END IF;

  -- Log delivery owner change for closures
  IF TG_TABLE_NAME = 'closures' AND 
     OLD.delivery_owner_id IS DISTINCT FROM NEW.delivery_owner_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('closure', NEW.id, 'delivery_owner', OLD.delivery_owner_id, NEW.delivery_owner_id, auth.uid());
  END IF;

  -- Log reference changes
  IF TG_TABLE_NAME IN ('leads', 'closures') THEN
    IF OLD.reference_type IS DISTINCT FROM NEW.reference_type OR
       OLD.reference_name IS DISTINCT FROM NEW.reference_name OR
       OLD.reference_mobile IS DISTINCT FROM NEW.reference_mobile THEN
      INSERT INTO public.ownership_change_logs 
        (entity_type, entity_id, change_type, old_value, new_value, changed_by)
      VALUES 
        (TG_TABLE_NAME, NEW.id, 'reference', 
         jsonb_build_object('type', OLD.reference_type, 'name', OLD.reference_name, 'mobile', OLD.reference_mobile),
         jsonb_build_object('type', NEW.reference_type, 'name', NEW.reference_name, 'mobile', NEW.reference_mobile),
         auth.uid());
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create triggers for ownership logging
DROP TRIGGER IF EXISTS log_lead_ownership_change ON public.leads;
CREATE TRIGGER log_lead_ownership_change
  AFTER UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.log_ownership_change();

DROP TRIGGER IF EXISTS log_closure_ownership_change ON public.closures;
CREATE TRIGGER log_closure_ownership_change
  AFTER UPDATE ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.log_ownership_change();

-- Function to copy reference from lead to closure
CREATE OR REPLACE FUNCTION public.copy_reference_from_lead()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lead_id IS NOT NULL THEN
    SELECT 
      reference_type, reference_name, reference_mobile, 
      reference_email, reference_company, internal_referrer_id, reference_notes
    INTO 
      NEW.reference_type, NEW.reference_name, NEW.reference_mobile,
      NEW.reference_email, NEW.reference_company, NEW.internal_referrer_id, NEW.reference_notes
    FROM public.leads
    WHERE id = NEW.lead_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to auto-copy reference
DROP TRIGGER IF EXISTS copy_reference_on_closure_insert ON public.closures;
CREATE TRIGGER copy_reference_on_closure_insert
  BEFORE INSERT ON public.closures
  FOR EACH ROW
  WHEN (NEW.lead_id IS NOT NULL)
  EXECUTE FUNCTION public.copy_reference_from_lead();

-- ====================================================
-- UPDATE RLS POLICIES FOR SECONDARY USER ACCESS
-- ====================================================

-- Drop existing policies and recreate with secondary user support
DROP POLICY IF EXISTS "Sales exec sees own leads, admin sees all" ON public.leads;
CREATE POLICY "Sales exec sees own and shared leads, admin sees all"
  ON public.leads FOR SELECT
  USING (
    sales_executive_id = auth.uid() OR 
    secondary_user_id = auth.uid() OR
    has_role(auth.uid(), 'admin'::app_role)
  );

DROP POLICY IF EXISTS "Sales exec can update own leads" ON public.leads;
CREATE POLICY "Sales exec can update own and shared leads"
  ON public.leads FOR UPDATE
  USING (
    sales_executive_id = auth.uid() OR 
    (secondary_user_id = auth.uid() AND secondary_user_access = 'write') OR
    has_role(auth.uid(), 'admin'::app_role)
  );

DROP POLICY IF EXISTS "Sales exec sees own closures, admin sees all" ON public.closures;
CREATE POLICY "Sales exec sees own and shared closures, admin sees all"
  ON public.closures FOR SELECT
  USING (
    sales_executive_id = auth.uid() OR 
    secondary_user_id = auth.uid() OR
    delivery_owner_id = auth.uid() OR
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'delivery'::app_role)
  );

DROP POLICY IF EXISTS "Sales exec can update own closures" ON public.closures;
CREATE POLICY "Sales exec can update own and shared closures"
  ON public.closures FOR UPDATE
  USING (
    (sales_executive_id = auth.uid() AND is_locked = false) OR 
    (secondary_user_id = auth.uid() AND secondary_user_access = 'write' AND is_locked = false) OR
    has_role(auth.uid(), 'admin'::app_role)
  );

-- ====================================================
-- CREATE UPDATED_AT TRIGGERS
-- ====================================================

DROP TRIGGER IF EXISTS update_reference_type_config_updated_at ON public.reference_type_config;
CREATE TRIGGER update_reference_type_config_updated_at
  BEFORE UPDATE ON public.reference_type_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_reference_tracking_updated_at ON public.reference_tracking;
CREATE TRIGGER update_reference_tracking_updated_at
  BEFORE UPDATE ON public.reference_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();