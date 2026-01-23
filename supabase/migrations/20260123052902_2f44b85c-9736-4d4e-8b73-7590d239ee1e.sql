-- Create enum for prospect status
CREATE TYPE prospect_status AS ENUM (
  'not_called',
  'call_attempted',
  'connected',
  'not_reachable',
  'interested',
  'not_interested',
  'callback_scheduled',
  'converted_to_lead',
  'do_not_call'
);

-- Create enum for call list priority
CREATE TYPE call_list_priority AS ENUM ('low', 'medium', 'high', 'urgent');

-- Create enum for prospect source
CREATE TYPE prospect_source AS ENUM ('excel_upload', 'manual', 'campaign', 'api');

-- Create call_lists (batches) table
CREATE TABLE public.call_lists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  list_name TEXT NOT NULL,
  description TEXT,
  priority call_list_priority NOT NULL DEFAULT 'medium',
  assigned_to UUID REFERENCES public.profiles(id),
  assigned_team_id UUID,
  max_call_attempts INTEGER NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT true,
  total_prospects INTEGER NOT NULL DEFAULT 0,
  called_count INTEGER NOT NULL DEFAULT 0,
  converted_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create prospects table
CREATE TABLE public.prospects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  prospect_number SERIAL,
  call_list_id UUID NOT NULL REFERENCES public.call_lists(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  contact_person TEXT,
  mobile TEXT NOT NULL,
  email TEXT,
  city TEXT,
  industry_id UUID REFERENCES public.industries(id),
  source prospect_source NOT NULL DEFAULT 'manual',
  source_detail TEXT,
  assigned_sales_executive_id UUID REFERENCES public.profiles(id),
  status prospect_status NOT NULL DEFAULT 'not_called',
  call_attempt_count INTEGER NOT NULL DEFAULT 0,
  last_call_date TIMESTAMP WITH TIME ZONE,
  next_callback_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  converted_lead_id UUID REFERENCES public.leads(id),
  converted_at TIMESTAMP WITH TIME ZONE,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create prospect_call_history for tracking all call attempts
CREATE TABLE public.prospect_call_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  prospect_id UUID NOT NULL REFERENCES public.prospects(id) ON DELETE CASCADE,
  call_log_id UUID REFERENCES public.daily_call_logs(id),
  call_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  outcome TEXT,
  notes TEXT,
  called_by UUID REFERENCES public.profiles(id),
  duration_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create prospect_audit_logs for tracking changes
CREATE TABLE public.prospect_audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  performed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add prospect_id to daily_call_logs to link calls to prospects
ALTER TABLE public.daily_call_logs 
ADD COLUMN IF NOT EXISTS prospect_id UUID REFERENCES public.prospects(id);

-- Create indexes for performance
CREATE INDEX idx_prospects_call_list ON public.prospects(call_list_id);
CREATE INDEX idx_prospects_assigned ON public.prospects(assigned_sales_executive_id);
CREATE INDEX idx_prospects_status ON public.prospects(status);
CREATE INDEX idx_prospects_mobile ON public.prospects(mobile);
CREATE INDEX idx_prospects_tenant ON public.prospects(tenant_id);
CREATE INDEX idx_call_lists_tenant ON public.call_lists(tenant_id);
CREATE INDEX idx_prospect_call_history_prospect ON public.prospect_call_history(prospect_id);

-- Enable RLS on all tables
ALTER TABLE public.call_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_call_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for call_lists
CREATE POLICY "Admin can view all call lists" ON public.call_lists
  FOR SELECT USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Sales can view assigned call lists" ON public.call_lists
  FOR SELECT USING (
    assigned_to = auth.uid() OR
    created_by = auth.uid()
  );

CREATE POLICY "Admin can manage call lists" ON public.call_lists
  FOR ALL USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

-- RLS Policies for prospects
CREATE POLICY "Admin can view all prospects" ON public.prospects
  FOR SELECT USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Sales can view assigned prospects" ON public.prospects
  FOR SELECT USING (
    assigned_sales_executive_id = auth.uid()
  );

CREATE POLICY "Admin can manage prospects" ON public.prospects
  FOR ALL USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Sales can update assigned prospects" ON public.prospects
  FOR UPDATE USING (
    assigned_sales_executive_id = auth.uid()
  );

-- RLS Policies for prospect_call_history
CREATE POLICY "Users can view their call history" ON public.prospect_call_history
  FOR SELECT USING (
    called_by = auth.uid() OR
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Users can create call history" ON public.prospect_call_history
  FOR INSERT WITH CHECK (
    called_by = auth.uid()
  );

-- RLS Policies for audit logs
CREATE POLICY "Admin can view audit logs" ON public.prospect_audit_logs
  FOR SELECT USING (
    public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "System can insert audit logs" ON public.prospect_audit_logs
  FOR INSERT WITH CHECK (true);

-- Function to update prospect stats after call
CREATE OR REPLACE FUNCTION public.update_prospect_after_call()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_max_attempts INTEGER;
BEGIN
  -- Update prospect call count and last call date
  UPDATE public.prospects
  SET 
    call_attempt_count = call_attempt_count + 1,
    last_call_date = NEW.call_date,
    updated_at = now()
  WHERE id = NEW.prospect_id;
  
  -- Check if max attempts exceeded
  SELECT cl.max_call_attempts INTO v_max_attempts
  FROM public.prospects p
  JOIN public.call_lists cl ON p.call_list_id = cl.id
  WHERE p.id = NEW.prospect_id;
  
  -- Auto-mark as not reachable if max attempts exceeded
  UPDATE public.prospects
  SET status = 'not_reachable'
  WHERE id = NEW.prospect_id
    AND call_attempt_count >= v_max_attempts
    AND status NOT IN ('converted_to_lead', 'interested', 'connected');
  
  RETURN NEW;
END;
$$;

-- Trigger for updating prospect after call
CREATE TRIGGER update_prospect_on_call
  AFTER INSERT ON public.prospect_call_history
  FOR EACH ROW
  EXECUTE FUNCTION public.update_prospect_after_call();

-- Function to update call list stats
CREATE OR REPLACE FUNCTION public.update_call_list_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Update list statistics
  UPDATE public.call_lists
  SET 
    total_prospects = (SELECT COUNT(*) FROM public.prospects WHERE call_list_id = COALESCE(NEW.call_list_id, OLD.call_list_id)),
    called_count = (SELECT COUNT(*) FROM public.prospects WHERE call_list_id = COALESCE(NEW.call_list_id, OLD.call_list_id) AND call_attempt_count > 0),
    converted_count = (SELECT COUNT(*) FROM public.prospects WHERE call_list_id = COALESCE(NEW.call_list_id, OLD.call_list_id) AND status = 'converted_to_lead'),
    updated_at = now()
  WHERE id = COALESCE(NEW.call_list_id, OLD.call_list_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Trigger for updating call list stats
CREATE TRIGGER update_list_stats_on_prospect_change
  AFTER INSERT OR UPDATE OR DELETE ON public.prospects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_call_list_stats();

-- Function to check duplicate prospect by mobile
CREATE OR REPLACE FUNCTION public.check_duplicate_prospect(p_mobile TEXT, p_call_list_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  existing_id UUID;
BEGIN
  SELECT id INTO existing_id
  FROM public.prospects
  WHERE mobile = p_mobile
    AND call_list_id = p_call_list_id
  LIMIT 1;
  
  RETURN existing_id;
END;
$$;

-- Function to convert prospect to lead
CREATE OR REPLACE FUNCTION public.convert_prospect_to_lead(
  p_prospect_id UUID,
  p_user_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_prospect RECORD;
  v_existing_lead_id UUID;
  v_new_lead_id UUID;
BEGIN
  -- Get prospect data
  SELECT * INTO v_prospect
  FROM public.prospects
  WHERE id = p_prospect_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prospect not found';
  END IF;
  
  IF v_prospect.status = 'converted_to_lead' THEN
    RAISE EXCEPTION 'Prospect already converted to lead';
  END IF;
  
  -- Check for existing lead with same mobile
  SELECT id INTO v_existing_lead_id
  FROM public.leads
  WHERE mobile = v_prospect.mobile
    AND is_archived = false
  LIMIT 1;
  
  IF v_existing_lead_id IS NOT NULL THEN
    RAISE EXCEPTION 'Lead already exists with this mobile number';
  END IF;
  
  -- Create new lead
  INSERT INTO public.leads (
    business_name,
    contact_person,
    mobile,
    client_email,
    city,
    industry_id,
    sales_executive_id,
    lead_source,
    source_channel_detail,
    remarks,
    tenant_id
  ) VALUES (
    v_prospect.business_name,
    v_prospect.contact_person,
    v_prospect.mobile,
    v_prospect.email,
    v_prospect.city,
    v_prospect.industry_id,
    COALESCE(v_prospect.assigned_sales_executive_id, p_user_id),
    'telecalling',
    'Converted from Prospect List',
    v_prospect.notes,
    v_prospect.tenant_id
  )
  RETURNING id INTO v_new_lead_id;
  
  -- Update prospect status
  UPDATE public.prospects
  SET 
    status = 'converted_to_lead',
    converted_lead_id = v_new_lead_id,
    converted_at = now(),
    is_locked = true,
    updated_at = now()
  WHERE id = p_prospect_id;
  
  -- Log the conversion
  INSERT INTO public.prospect_audit_logs (
    tenant_id,
    action,
    entity_type,
    entity_id,
    new_values,
    performed_by
  ) VALUES (
    v_prospect.tenant_id,
    'convert_to_lead',
    'prospect',
    p_prospect_id,
    jsonb_build_object('lead_id', v_new_lead_id),
    p_user_id
  );
  
  RETURN v_new_lead_id;
END;
$$;

-- Enable realtime for prospects
ALTER PUBLICATION supabase_realtime ADD TABLE public.prospects;
ALTER PUBLICATION supabase_realtime ADD TABLE public.call_lists;