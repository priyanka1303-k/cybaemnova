
-- =====================================================
-- PART 1: ENHANCED USER MANAGEMENT
-- =====================================================

-- Add new fields to profiles for user management
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS mobile text,
ADD COLUMN IF NOT EXISTS pod text DEFAULT 'india' CHECK (pod IN ('india', 'global', 'custom')),
ADD COLUMN IF NOT EXISTS reports_to uuid REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS user_status text DEFAULT 'active' CHECK (user_status IN ('active', 'disabled', 'exit')),
ADD COLUMN IF NOT EXISTS start_date date,
ADD COLUMN IF NOT EXISTS end_date date,
ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

-- =====================================================
-- PART 2: DYNAMIC ROLE MANAGEMENT
-- =====================================================

-- Create dynamic roles table (replacing hardcoded enum)
CREATE TABLE IF NOT EXISTS public.custom_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key text UNIQUE NOT NULL,
  role_name text NOT NULL,
  description text,
  role_type text NOT NULL CHECK (role_type IN ('founder', 'manager', 'executive', 'support', 'client')),
  is_system_role boolean DEFAULT false,
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Insert default system roles
INSERT INTO public.custom_roles (role_key, role_name, description, role_type, is_system_role, display_order)
VALUES 
  ('admin', 'Admin / Manager', 'Full system access', 'manager', true, 1),
  ('founder', 'Founder', 'Founder level access with all privileges', 'founder', true, 0),
  ('sales_executive', 'Sales Executive', 'Sales team member', 'executive', true, 3),
  ('delivery', 'Delivery Team', 'Delivery and support team', 'support', true, 4),
  ('branch_manager', 'Branch Manager', 'Branch level management', 'manager', true, 2),
  ('client', 'Client', 'External client access', 'client', true, 5)
ON CONFLICT (role_key) DO NOTHING;

-- Secondary roles for users
CREATE TABLE IF NOT EXISTS public.user_secondary_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  UNIQUE(user_id, role_id)
);

-- =====================================================
-- PART 3: MODULE-LEVEL ACCESS CONTROL
-- =====================================================

CREATE TABLE IF NOT EXISTS public.role_module_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  module_key text NOT NULL,
  module_name text NOT NULL,
  has_access boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(role_id, module_key)
);

-- Insert default modules for each role
INSERT INTO public.role_module_access (role_id, module_key, module_name, has_access)
SELECT 
  r.id,
  m.module_key,
  m.module_name,
  CASE 
    WHEN r.role_key IN ('admin', 'founder') THEN true
    WHEN r.role_key = 'sales_executive' AND m.module_key IN ('leads', 'deals', 'calling_tracker', 'targets', 'incentives') THEN true
    WHEN r.role_key = 'delivery' AND m.module_key IN ('deals', 'delivery') THEN true
    WHEN r.role_key = 'branch_manager' AND m.module_key IN ('leads', 'deals', 'calling_tracker', 'targets', 'incentives', 'team_dashboard') THEN true
    ELSE false
  END
FROM public.custom_roles r
CROSS JOIN (
  VALUES 
    ('leads', 'Leads'),
    ('deals', 'Deals'),
    ('calling_tracker', 'Calling Tracker'),
    ('targets', 'Targets'),
    ('incentives', 'Incentives'),
    ('weekly_reviews', 'Weekly Reviews'),
    ('board_dashboard', 'Board Dashboard'),
    ('settings', 'Settings'),
    ('integrations', 'Integrations'),
    ('ai_insights', 'AI Insights'),
    ('delivery', 'Delivery'),
    ('team_dashboard', 'Team Dashboard'),
    ('user_management', 'User Management'),
    ('audit_logs', 'Audit Logs')
) AS m(module_key, module_name)
ON CONFLICT (role_id, module_key) DO NOTHING;

-- =====================================================
-- PART 4: FEATURE-LEVEL PERMISSIONS (CRUD + Approve + Export)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.role_feature_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  feature_key text NOT NULL,
  feature_name text NOT NULL,
  can_view boolean DEFAULT false,
  can_create boolean DEFAULT false,
  can_edit boolean DEFAULT false,
  can_delete boolean DEFAULT false,
  can_approve boolean DEFAULT false,
  can_export boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(role_id, feature_key)
);

-- Insert default feature permissions
INSERT INTO public.role_feature_permissions (role_id, feature_key, feature_name, can_view, can_create, can_edit, can_delete, can_approve, can_export)
SELECT 
  r.id,
  f.feature_key,
  f.feature_name,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true 
       WHEN r.role_key = 'sales_executive' AND f.feature_key IN ('leads', 'deals', 'calls') THEN true 
       ELSE false END,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true 
       WHEN r.role_key = 'sales_executive' AND f.feature_key IN ('leads', 'deals', 'calls') THEN true 
       ELSE false END,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true 
       WHEN r.role_key = 'sales_executive' AND f.feature_key IN ('leads', 'deals', 'calls') THEN true 
       ELSE false END,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true ELSE false END,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true ELSE false END,
  CASE WHEN r.role_key IN ('admin', 'founder') THEN true ELSE false END
FROM public.custom_roles r
CROSS JOIN (
  VALUES 
    ('leads', 'Leads'),
    ('deals', 'Deals'),
    ('calls', 'Call Logs'),
    ('targets', 'Targets'),
    ('incentives', 'Incentives'),
    ('payments', 'Payments'),
    ('invoices', 'Invoices'),
    ('users', 'Users'),
    ('roles', 'Roles'),
    ('teams', 'Teams'),
    ('services', 'Services'),
    ('industries', 'Industries'),
    ('reports', 'Reports'),
    ('ai_actions', 'AI Actions')
) AS f(feature_key, feature_name)
ON CONFLICT (role_id, feature_key) DO NOTHING;

-- =====================================================
-- PART 5: FIELD-LEVEL VISIBILITY
-- =====================================================

CREATE TABLE IF NOT EXISTS public.role_field_visibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  entity_type text NOT NULL,
  field_key text NOT NULL,
  field_label text NOT NULL,
  is_visible boolean DEFAULT true,
  is_editable boolean DEFAULT true,
  is_hidden boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(role_id, entity_type, field_key)
);

-- Insert sensitive field restrictions for non-admin roles
INSERT INTO public.role_field_visibility (role_id, entity_type, field_key, field_label, is_visible, is_editable, is_hidden)
SELECT 
  r.id,
  f.entity_type,
  f.field_key,
  f.field_label,
  CASE 
    WHEN r.role_key IN ('admin', 'founder') THEN true
    WHEN f.field_key IN ('salary', 'ctc', 'deal_margin') THEN false
    ELSE true
  END,
  CASE 
    WHEN r.role_key IN ('admin', 'founder') THEN true
    WHEN f.field_key IN ('salary', 'ctc', 'deal_margin', 'amount') AND r.role_key NOT IN ('admin', 'founder') THEN false
    ELSE true
  END,
  CASE 
    WHEN r.role_key NOT IN ('admin', 'founder') AND f.field_key IN ('salary', 'ctc') THEN true
    ELSE false
  END
FROM public.custom_roles r
CROSS JOIN (
  VALUES 
    ('lead', 'amount', 'Expected Amount'),
    ('lead', 'lead_score', 'Lead Score'),
    ('deal', 'amount', 'Deal Amount'),
    ('deal', 'deal_margin', 'Deal Margin'),
    ('deal', 'deal_probability', 'Deal Probability'),
    ('user', 'salary', 'Salary'),
    ('user', 'ctc', 'CTC'),
    ('incentive', 'incentive_amount', 'Incentive Amount'),
    ('incentive', 'payout_mode', 'Payout Mode')
) AS f(entity_type, field_key, field_label)
ON CONFLICT (role_id, entity_type, field_key) DO NOTHING;

-- =====================================================
-- PART 6: ENHANCED TEAM MANAGEMENT
-- =====================================================

-- Add new fields to sales_teams
ALTER TABLE public.sales_teams
ADD COLUMN IF NOT EXISTS pod text DEFAULT 'india' CHECK (pod IN ('india', 'global', 'custom')),
ADD COLUMN IF NOT EXISTS team_lead_id uuid REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS services_owned uuid[],
ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);

-- =====================================================
-- PART 7: USER-TO-TEAM LINKING
-- =====================================================

-- Add primary team to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS primary_team_id uuid REFERENCES public.sales_teams(id);

-- =====================================================
-- PART 8: ACCESS CONTROL AUDIT LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS public.access_control_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  changed_by uuid REFERENCES auth.users(id) NOT NULL,
  old_values jsonb,
  new_values jsonb,
  change_reason text,
  ip_address text,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_secondary_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_module_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_feature_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_field_visibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_control_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies for custom_roles (viewable by all authenticated, editable by admin)
CREATE POLICY "Anyone can view roles" ON public.custom_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage roles" ON public.custom_roles FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for role_module_access
CREATE POLICY "Anyone can view module access" ON public.role_module_access FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage module access" ON public.role_module_access FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for role_feature_permissions
CREATE POLICY "Anyone can view feature permissions" ON public.role_feature_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage feature permissions" ON public.role_feature_permissions FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for role_field_visibility
CREATE POLICY "Anyone can view field visibility" ON public.role_field_visibility FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage field visibility" ON public.role_field_visibility FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for user_secondary_roles
CREATE POLICY "Users can view their own secondary roles" ON public.user_secondary_roles FOR SELECT TO authenticated 
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage secondary roles" ON public.user_secondary_roles FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for access_control_audit
CREATE POLICY "Admins can view audit logs" ON public.access_control_audit FOR SELECT TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "System can insert audit logs" ON public.access_control_audit FOR INSERT TO authenticated 
  WITH CHECK (true);

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to check module access
CREATE OR REPLACE FUNCTION public.has_module_access(p_user_id uuid, p_module_key text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_access boolean := false;
BEGIN
  -- Check primary role
  SELECT rma.has_access INTO v_has_access
  FROM public.user_roles ur
  JOIN public.custom_roles cr ON cr.role_key = ur.role::text
  JOIN public.role_module_access rma ON rma.role_id = cr.id
  WHERE ur.user_id = p_user_id AND rma.module_key = p_module_key;
  
  IF v_has_access THEN RETURN true; END IF;
  
  -- Check secondary roles
  SELECT true INTO v_has_access
  FROM public.user_secondary_roles usr
  JOIN public.role_module_access rma ON rma.role_id = usr.role_id
  WHERE usr.user_id = p_user_id AND rma.module_key = p_module_key AND rma.has_access = true
  LIMIT 1;
  
  RETURN COALESCE(v_has_access, false);
END;
$$;

-- Function to check feature permission
CREATE OR REPLACE FUNCTION public.has_feature_permission(p_user_id uuid, p_feature_key text, p_action text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_permission boolean := false;
BEGIN
  SELECT 
    CASE p_action
      WHEN 'view' THEN rfp.can_view
      WHEN 'create' THEN rfp.can_create
      WHEN 'edit' THEN rfp.can_edit
      WHEN 'delete' THEN rfp.can_delete
      WHEN 'approve' THEN rfp.can_approve
      WHEN 'export' THEN rfp.can_export
      ELSE false
    END INTO v_has_permission
  FROM public.user_roles ur
  JOIN public.custom_roles cr ON cr.role_key = ur.role::text
  JOIN public.role_feature_permissions rfp ON rfp.role_id = cr.id
  WHERE ur.user_id = p_user_id AND rfp.feature_key = p_feature_key;
  
  IF v_has_permission THEN RETURN true; END IF;
  
  -- Check secondary roles
  SELECT true INTO v_has_permission
  FROM public.user_secondary_roles usr
  JOIN public.role_feature_permissions rfp ON rfp.role_id = usr.role_id
  WHERE usr.user_id = p_user_id 
    AND rfp.feature_key = p_feature_key
    AND (
      (p_action = 'view' AND rfp.can_view) OR
      (p_action = 'create' AND rfp.can_create) OR
      (p_action = 'edit' AND rfp.can_edit) OR
      (p_action = 'delete' AND rfp.can_delete) OR
      (p_action = 'approve' AND rfp.can_approve) OR
      (p_action = 'export' AND rfp.can_export)
    )
  LIMIT 1;
  
  RETURN COALESCE(v_has_permission, false);
END;
$$;

-- Function to check field visibility
CREATE OR REPLACE FUNCTION public.is_field_visible(p_user_id uuid, p_entity_type text, p_field_key text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_visible boolean := true;
BEGIN
  SELECT rfv.is_visible AND NOT rfv.is_hidden INTO v_is_visible
  FROM public.user_roles ur
  JOIN public.custom_roles cr ON cr.role_key = ur.role::text
  JOIN public.role_field_visibility rfv ON rfv.role_id = cr.id
  WHERE ur.user_id = p_user_id 
    AND rfv.entity_type = p_entity_type 
    AND rfv.field_key = p_field_key;
  
  RETURN COALESCE(v_is_visible, true);
END;
$$;

-- Trigger to log access control changes
CREATE OR REPLACE FUNCTION public.log_access_control_change()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.access_control_audit (action_type, entity_type, entity_id, changed_by, old_values, new_values)
  VALUES (
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create audit triggers
DROP TRIGGER IF EXISTS audit_custom_roles ON public.custom_roles;
CREATE TRIGGER audit_custom_roles
  AFTER INSERT OR UPDATE OR DELETE ON public.custom_roles
  FOR EACH ROW EXECUTE FUNCTION public.log_access_control_change();

DROP TRIGGER IF EXISTS audit_role_module_access ON public.role_module_access;
CREATE TRIGGER audit_role_module_access
  AFTER INSERT OR UPDATE OR DELETE ON public.role_module_access
  FOR EACH ROW EXECUTE FUNCTION public.log_access_control_change();

DROP TRIGGER IF EXISTS audit_role_feature_permissions ON public.role_feature_permissions;
CREATE TRIGGER audit_role_feature_permissions
  AFTER INSERT OR UPDATE OR DELETE ON public.role_feature_permissions
  FOR EACH ROW EXECUTE FUNCTION public.log_access_control_change();

DROP TRIGGER IF EXISTS audit_user_secondary_roles ON public.user_secondary_roles;
CREATE TRIGGER audit_user_secondary_roles
  AFTER INSERT OR UPDATE OR DELETE ON public.user_secondary_roles
  FOR EACH ROW EXECUTE FUNCTION public.log_access_control_change();
