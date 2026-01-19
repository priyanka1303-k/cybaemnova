-- =====================================================
-- PART 1: ROLE TEMPLATES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.role_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text UNIQUE NOT NULL,
  template_name text NOT NULL,
  description text,
  role_type text NOT NULL DEFAULT 'executive',
  default_module_access jsonb DEFAULT '{}',
  default_feature_permissions jsonb DEFAULT '{}',
  default_field_visibility jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.role_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for role_templates
CREATE POLICY "Admins can manage role templates"
ON public.role_templates
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "All authenticated users can view role templates"
ON public.role_templates
FOR SELECT
TO authenticated
USING (true);

-- Insert default role templates
INSERT INTO public.role_templates (template_key, template_name, description, role_type, display_order, default_module_access, default_feature_permissions)
VALUES 
  ('founder_admin', 'Founder / Admin', 'Full system access with all privileges', 'founder', 1, 
   '{"leads": true, "deals": true, "calling_tracker": true, "targets": true, "incentives": true, "weekly_reviews": true, "board_dashboard": true, "settings": true, "integrations": true, "ai_insights": true, "delivery": true, "team_dashboard": true, "user_management": true, "audit_logs": true}',
   '{"leads": {"can_view": true, "can_create": true, "can_edit": true, "can_delete": true, "can_approve": true, "can_export": true}, "deals": {"can_view": true, "can_create": true, "can_edit": true, "can_delete": true, "can_approve": true, "can_export": true}}'
  ),
  ('sales_lead', 'Sales Lead', 'Team lead with limited management access', 'manager', 2,
   '{"leads": true, "deals": true, "calling_tracker": true, "targets": true, "incentives": true, "team_dashboard": true}',
   '{"leads": {"can_view": true, "can_create": true, "can_edit": true, "can_delete": false, "can_approve": false, "can_export": true}}'
  ),
  ('sales_executive', 'Sales Executive', 'Sales team member with basic access', 'executive', 3,
   '{"leads": true, "deals": true, "calling_tracker": true, "targets": true, "incentives": true}',
   '{"leads": {"can_view": true, "can_create": true, "can_edit": true, "can_delete": false, "can_approve": false, "can_export": false}}'
  ),
  ('delivery_support', 'Delivery / Support', 'Delivery and support team member', 'support', 4,
   '{"deals": true, "delivery": true}',
   '{"deals": {"can_view": true, "can_create": false, "can_edit": true, "can_delete": false, "can_approve": false, "can_export": false}}'
  ),
  ('marketing', 'Marketing', 'Marketing team with lead and analytics access', 'executive', 5,
   '{"leads": true, "board_dashboard": true, "integrations": true}',
   '{"leads": {"can_view": true, "can_create": true, "can_edit": false, "can_delete": false, "can_approve": false, "can_export": true}}'
  ),
  ('finance', 'Finance', 'Finance team with payment and incentive access', 'executive', 6,
   '{"deals": true, "incentives": true, "audit_logs": true}',
   '{"deals": {"can_view": true, "can_create": false, "can_edit": false, "can_delete": false, "can_approve": true, "can_export": true}}'
  ),
  ('client_readonly', 'Client (Read-only)', 'External client with view-only access', 'client', 7,
   '{"deals": true}',
   '{"deals": {"can_view": true, "can_create": false, "can_edit": false, "can_delete": false, "can_approve": false, "can_export": false}}'
  )
ON CONFLICT (template_key) DO NOTHING;

-- =====================================================
-- PART 2: TEMPORARY ROLE ASSIGNMENTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.temporary_role_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  temporary_role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  original_role_key text NOT NULL,
  start_datetime timestamp with time zone NOT NULL,
  end_datetime timestamp with time zone NOT NULL,
  reason text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  expired_at timestamp with time zone,
  reverted_by uuid REFERENCES auth.users(id),
  CONSTRAINT valid_date_range CHECK (end_datetime > start_datetime)
);

-- Enable RLS
ALTER TABLE public.temporary_role_assignments ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can manage temporary role assignments"
ON public.temporary_role_assignments
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own temporary assignments"
ON public.temporary_role_assignments
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Index for quick lookups
CREATE INDEX idx_temp_role_user_active ON public.temporary_role_assignments(user_id, is_active) WHERE is_active = true;
CREATE INDEX idx_temp_role_end_datetime ON public.temporary_role_assignments(end_datetime) WHERE is_active = true;

-- =====================================================
-- PART 3: USER LIFECYCLE STATES
-- =====================================================

-- Add lifecycle columns to profiles if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'lifecycle_state') THEN
    ALTER TABLE public.profiles ADD COLUMN lifecycle_state text DEFAULT 'active';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'lifecycle_changed_at') THEN
    ALTER TABLE public.profiles ADD COLUMN lifecycle_changed_at timestamp with time zone;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'lifecycle_changed_by') THEN
    ALTER TABLE public.profiles ADD COLUMN lifecycle_changed_by uuid REFERENCES auth.users(id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'pip_start_date') THEN
    ALTER TABLE public.profiles ADD COLUMN pip_start_date date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'notice_period_start') THEN
    ALTER TABLE public.profiles ADD COLUMN notice_period_start date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'notice_period_end') THEN
    ALTER TABLE public.profiles ADD COLUMN notice_period_end date;
  END IF;
END $$;

-- =====================================================
-- PART 4: PERMISSION VALIDATION RULES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.permission_validation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_key text UNIQUE NOT NULL,
  rule_name text NOT NULL,
  description text,
  required_permission text NOT NULL,
  dependent_permission text NOT NULL,
  error_message text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.permission_validation_rules ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Everyone can view validation rules"
ON public.permission_validation_rules
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage validation rules"
ON public.permission_validation_rules
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Insert default validation rules
INSERT INTO public.permission_validation_rules (rule_key, rule_name, description, required_permission, dependent_permission, error_message)
VALUES 
  ('delete_requires_view', 'Delete requires View', 'Cannot have delete permission without view permission', 'can_delete', 'can_view', 'Delete permission requires View permission to be enabled'),
  ('edit_requires_view', 'Edit requires View', 'Cannot have edit permission without view permission', 'can_edit', 'can_view', 'Edit permission requires View permission to be enabled'),
  ('create_requires_view', 'Create requires View', 'Cannot have create permission without view permission', 'can_create', 'can_view', 'Create permission requires View permission to be enabled'),
  ('approve_requires_view', 'Approve requires View', 'Cannot have approve permission without view permission', 'can_approve', 'can_view', 'Approve permission requires View permission to be enabled'),
  ('approve_requires_edit', 'Approve requires Edit', 'Cannot have approve permission without edit permission', 'can_approve', 'can_edit', 'Approve permission requires Edit permission to be enabled'),
  ('export_requires_view', 'Export requires View', 'Cannot have export permission without view permission', 'can_export', 'can_view', 'Export permission requires View permission to be enabled')
ON CONFLICT (rule_key) DO NOTHING;

-- =====================================================
-- PART 5: ROLE GOVERNANCE AUDIT LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS public.role_governance_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  actor_id uuid REFERENCES auth.users(id) NOT NULL,
  actor_name text,
  old_values jsonb,
  new_values jsonb,
  reason text,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.role_governance_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can view role governance audit"
ON public.role_governance_audit
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert role governance audit"
ON public.role_governance_audit
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Index for quick lookups
CREATE INDEX idx_role_governance_audit_entity ON public.role_governance_audit(entity_type, entity_id);
CREATE INDEX idx_role_governance_audit_actor ON public.role_governance_audit(actor_id);
CREATE INDEX idx_role_governance_audit_created ON public.role_governance_audit(created_at DESC);

-- =====================================================
-- PART 6: FUNCTION TO CHECK ACTIVE TEMPORARY ROLE
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_user_effective_role(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_temp_role text;
  v_original_role text;
BEGIN
  -- Check for active temporary role assignment
  SELECT cr.role_key INTO v_temp_role
  FROM public.temporary_role_assignments tra
  JOIN public.custom_roles cr ON tra.temporary_role_id = cr.id
  WHERE tra.user_id = p_user_id
    AND tra.is_active = true
    AND tra.start_datetime <= now()
    AND tra.end_datetime > now()
  ORDER BY tra.created_at DESC
  LIMIT 1;
  
  IF v_temp_role IS NOT NULL THEN
    RETURN v_temp_role;
  END IF;
  
  -- Return original role from user_roles
  SELECT role::text INTO v_original_role
  FROM public.user_roles
  WHERE user_id = p_user_id
  LIMIT 1;
  
  RETURN COALESCE(v_original_role, 'user');
END;
$$;

-- =====================================================
-- PART 7: FUNCTION TO AUTO-EXPIRE TEMPORARY ROLES
-- =====================================================

CREATE OR REPLACE FUNCTION public.expire_temporary_roles()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.temporary_role_assignments
  SET is_active = false,
      expired_at = now(),
      updated_at = now()
  WHERE is_active = true
    AND end_datetime <= now();
END;
$$;