
-- ============================================================
-- COMPREHENSIVE MULTI-TENANT SAAS ARCHITECTURE
-- ============================================================

-- STEP 1: Create enums for tenant management
DO $$ BEGIN
  CREATE TYPE public.tenant_status AS ENUM ('active', 'suspended', 'trial', 'churned');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.tenant_plan AS ENUM ('free', 'starter', 'professional', 'enterprise');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- STEP 2: Create tenants table
CREATE TABLE IF NOT EXISTS public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  subdomain TEXT UNIQUE,
  slug TEXT UNIQUE NOT NULL,
  status public.tenant_status DEFAULT 'trial',
  plan public.tenant_plan DEFAULT 'free',
  primary_admin_id UUID,
  logo_url TEXT,
  user_limit INTEGER DEFAULT 10,
  trial_expires_at TIMESTAMP WITH TIME ZONE,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default tenant if not exists
INSERT INTO public.tenants (id, name, slug, status, plan)
VALUES ('00000000-0000-0000-0000-000000000001', 'Default Company', 'default', 'active', 'enterprise')
ON CONFLICT (id) DO NOTHING;

-- STEP 3: Create tenant_audit_logs table
CREATE TABLE IF NOT EXISTS public.tenant_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- STEP 4: Add tenant_id column to existing tables (if not exists)
DO $$ 
DECLARE
  tables_to_update TEXT[] := ARRAY[
    'user_roles', 'custom_roles', 'sales_teams', 'incentives', 'daily_call_logs',
    'client_details', 'services', 'integration_settings', 'ai_configuration',
    'audit_logs', 'email_queue', 'payment_transactions', 'captcha_settings',
    'notifications', 'branches', 'profiles', 'leads', 'closures', 'invoices',
    'industries', 'chat_rooms', 'commission_rules', 'commission_records',
    'delivery_sla', 'delivery_assignment_rules', 'custom_field_definitions',
    'custom_field_values', 'faq_knowledge', 'gamification_settings', 'badges',
    'user_badges', 'leaderboard_config', 'milestone_rewards', 'user_milestone_progress',
    'incentive_analytics_snapshots', 'ai_incentive_suggestions', 'incentive_audit_logs',
    'message_templates', 'lead_integration_settings', 'lead_sync_logs',
    'calling_automations', 'calling_targets', 'sla_alerts', 'ai_insights',
    'ai_coaching_suggestions', 'ai_performance_predictions', 'ai_action_log',
    'ai_override_logs', 'background_jobs', 'data_export_logs', 'email_logs',
    'call_logs', 'chat_messages', 'chat_participants', 'client_feedback',
    'ownership_change_logs', 'field_change_log', 'target_audit_log',
    'access_control_audit', 'rate_limits', 'user_invite_tokens',
    'temporary_role_assignments', 'user_secondary_roles', 'role_module_access',
    'role_feature_permissions', 'role_field_visibility', 'efficiency_settings',
    'exchange_rate_cache', 'organization_settings', 'theme_settings'
  ];
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY tables_to_update
  LOOP
    BEGIN
      EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS tenant_id UUID DEFAULT ''00000000-0000-0000-0000-000000000001''', tbl);
    EXCEPTION WHEN undefined_table THEN
      -- Table doesn't exist, skip
      NULL;
    END;
  END LOOP;
END $$;

-- STEP 5: Create helper functions
CREATE OR REPLACE FUNCTION public.get_user_tenant_id(p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO v_tenant_id
  FROM public.profiles
  WHERE id = p_user_id;
  
  RETURN COALESCE(v_tenant_id, '00000000-0000-0000-0000-000000000001'::UUID);
END;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = 'super_admin'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_access(p_user_id UUID, p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_super_admin(p_user_id) THEN
    RETURN TRUE;
  END IF;
  
  RETURN public.get_user_tenant_id(p_user_id) = p_tenant_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_tenant_user_limit(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_count INTEGER;
  v_user_limit INTEGER;
BEGIN
  SELECT user_limit INTO v_user_limit FROM public.tenants WHERE id = p_tenant_id;
  SELECT COUNT(*) INTO v_user_count FROM public.profiles WHERE tenant_id = p_tenant_id;
  RETURN v_user_count < COALESCE(v_user_limit, 999999);
END;
$$;

CREATE OR REPLACE FUNCTION public.tenant_has_feature(p_tenant_id UUID, p_feature_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings JSONB;
  v_plan public.tenant_plan;
BEGIN
  SELECT settings, plan INTO v_settings, v_plan FROM public.tenants WHERE id = p_tenant_id;
  
  IF v_settings ? 'features' AND v_settings->'features' ? p_feature_key THEN
    RETURN (v_settings->'features'->>p_feature_key)::BOOLEAN;
  END IF;
  
  RETURN v_plan IN ('professional', 'enterprise');
END;
$$;

CREATE OR REPLACE FUNCTION public.log_tenant_event(
  p_tenant_id UUID,
  p_action TEXT,
  p_entity_type TEXT DEFAULT NULL,
  p_entity_id UUID DEFAULT NULL,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO public.tenant_audit_logs (tenant_id, user_id, action, entity_type, entity_id, old_values, new_values)
  VALUES (p_tenant_id, auth.uid(), p_action, p_entity_type, p_entity_id, p_old_values, p_new_values)
  RETURNING id INTO v_log_id;
  RETURN v_log_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_tenant_id_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.tenant_id IS NULL THEN
    NEW.tenant_id := public.get_user_tenant_id(auth.uid());
  END IF;
  RETURN NEW;
END;
$$;

-- STEP 6: Create indexes
CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON public.tenants(subdomain);
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON public.tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_status ON public.tenants(status);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_tenant_id ON public.tenant_audit_logs(tenant_id);

-- STEP 7: Enable RLS on tenant tables
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_audit_logs ENABLE ROW LEVEL SECURITY;

-- STEP 8: Create RLS policies for tenants
DROP POLICY IF EXISTS "Super admins can manage all tenants" ON public.tenants;
CREATE POLICY "Super admins can manage all tenants" ON public.tenants
  FOR ALL USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can view their own tenant" ON public.tenants;
CREATE POLICY "Users can view their own tenant" ON public.tenants
  FOR SELECT USING (id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Tenant admins can update their tenant" ON public.tenants;
CREATE POLICY "Tenant admins can update their tenant" ON public.tenants
  FOR UPDATE USING (
    id = public.get_user_tenant_id(auth.uid()) 
    AND primary_admin_id = auth.uid()
  );

-- STEP 9: Create RLS policies for tenant_audit_logs
DROP POLICY IF EXISTS "Super admins can view all audit logs" ON public.tenant_audit_logs;
CREATE POLICY "Super admins can view all audit logs" ON public.tenant_audit_logs
  FOR SELECT USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can view their tenant audit logs" ON public.tenant_audit_logs;
CREATE POLICY "Users can view their tenant audit logs" ON public.tenant_audit_logs
  FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- STEP 10: Create update trigger for tenants
DROP TRIGGER IF EXISTS update_tenants_updated_at ON public.tenants;
CREATE TRIGGER update_tenants_updated_at
  BEFORE UPDATE ON public.tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- STEP 11: Add foreign key for tenant_audit_logs
DO $$ BEGIN
  ALTER TABLE public.tenant_audit_logs
    ADD CONSTRAINT tenant_audit_logs_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
