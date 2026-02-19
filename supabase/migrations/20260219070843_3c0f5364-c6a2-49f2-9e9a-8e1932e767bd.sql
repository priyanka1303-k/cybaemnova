
-- Drop and rebuild the partial role_module_access table
DROP TABLE IF EXISTS public.role_module_access CASCADE;

-- Global reference tables (all CREATE IF NOT EXISTS safe)
CREATE TABLE IF NOT EXISTS public.system_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name TEXT NOT NULL,
  role_type TEXT NOT NULL DEFAULT 'system',
  description TEXT,
  is_editable BOOLEAN DEFAULT false,
  display_order INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.modules_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key TEXT UNIQUE NOT NULL,
  module_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'core',
  icon TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.features_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key TEXT UNIQUE NOT NULL,
  feature_name TEXT NOT NULL,
  module_key TEXT NOT NULL,
  description TEXT,
  required_plan TEXT NOT NULL DEFAULT 'starter',
  is_active BOOLEAN DEFAULT true,
  display_order INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_capabilities_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capability_key TEXT UNIQUE NOT NULL,
  capability_name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'sales_ai',
  required_plan TEXT NOT NULL DEFAULT 'growth',
  is_active BOOLEAN DEFAULT true,
  display_order INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tenant roles
CREATE TABLE IF NOT EXISTS public.tenant_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  role_name TEXT NOT NULL,
  role_key TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  is_system_role BOOLEAN DEFAULT false,
  display_order INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, role_key)
);

ALTER TABLE public.tenant_roles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tenant_roles' AND policyname='tr_select') THEN
    EXECUTE 'CREATE POLICY tr_select ON public.tenant_roles FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tenant_roles' AND policyname='tr_insert') THEN
    EXECUTE 'CREATE POLICY tr_insert ON public.tenant_roles FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tenant_roles' AND policyname='tr_update') THEN
    EXECUTE 'CREATE POLICY tr_update ON public.tenant_roles FOR UPDATE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())) WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tenant_roles' AND policyname='tr_delete') THEN
    EXECUTE 'CREATE POLICY tr_delete ON public.tenant_roles FOR DELETE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

-- User role mapping
CREATE TABLE IF NOT EXISTS public.user_role_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  role_key TEXT NOT NULL,
  role_source TEXT NOT NULL DEFAULT 'system',
  assigned_by UUID,
  assigned_at TIMESTAMPTZ DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  UNIQUE(tenant_id, user_id, role_key)
);

ALTER TABLE public.user_role_mapping ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='user_role_mapping' AND policyname='urm_select') THEN
    EXECUTE 'CREATE POLICY urm_select ON public.user_role_mapping FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='user_role_mapping' AND policyname='urm_insert') THEN
    EXECUTE 'CREATE POLICY urm_insert ON public.user_role_mapping FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='user_role_mapping' AND policyname='urm_update') THEN
    EXECUTE 'CREATE POLICY urm_update ON public.user_role_mapping FOR UPDATE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())) WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='user_role_mapping' AND policyname='urm_delete') THEN
    EXECUTE 'CREATE POLICY urm_delete ON public.user_role_mapping FOR DELETE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_urm_tenant_user ON public.user_role_mapping(tenant_id, user_id);

-- Role → Module access
CREATE TABLE IF NOT EXISTS public.role_module_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  role_key TEXT NOT NULL,
  module_key TEXT NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_approve BOOLEAN DEFAULT false,
  can_export BOOLEAN DEFAULT false,
  can_bulk_update BOOLEAN DEFAULT false,
  can_execute_ai BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, role_key, module_key)
);

ALTER TABLE public.role_module_access ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_module_access' AND policyname='rma_select') THEN
    EXECUTE 'CREATE POLICY rma_select ON public.role_module_access FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_module_access' AND policyname='rma_insert') THEN
    EXECUTE 'CREATE POLICY rma_insert ON public.role_module_access FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_module_access' AND policyname='rma_update') THEN
    EXECUTE 'CREATE POLICY rma_update ON public.role_module_access FOR UPDATE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())) WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_module_access' AND policyname='rma_delete') THEN
    EXECUTE 'CREATE POLICY rma_delete ON public.role_module_access FOR DELETE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_rma_tenant_role ON public.role_module_access(tenant_id, role_key);

-- Role → Feature access
CREATE TABLE IF NOT EXISTS public.role_feature_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  role_key TEXT NOT NULL,
  feature_key TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, role_key, feature_key)
);

ALTER TABLE public.role_feature_access ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_feature_access' AND policyname='rfa_select') THEN
    EXECUTE 'CREATE POLICY rfa_select ON public.role_feature_access FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_feature_access' AND policyname='rfa_insert') THEN
    EXECUTE 'CREATE POLICY rfa_insert ON public.role_feature_access FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_feature_access' AND policyname='rfa_update') THEN
    EXECUTE 'CREATE POLICY rfa_update ON public.role_feature_access FOR UPDATE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())) WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_feature_access' AND policyname='rfa_delete') THEN
    EXECUTE 'CREATE POLICY rfa_delete ON public.role_feature_access FOR DELETE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

-- Role → AI capability access
CREATE TABLE IF NOT EXISTS public.role_ai_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  role_key TEXT NOT NULL,
  capability_key TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  daily_usage_limit INT DEFAULT 50,
  monthly_usage_limit INT DEFAULT 1000,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, role_key, capability_key)
);

ALTER TABLE public.role_ai_access ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_ai_access' AND policyname='raa_select') THEN
    EXECUTE 'CREATE POLICY raa_select ON public.role_ai_access FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_ai_access' AND policyname='raa_insert') THEN
    EXECUTE 'CREATE POLICY raa_insert ON public.role_ai_access FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_ai_access' AND policyname='raa_update') THEN
    EXECUTE 'CREATE POLICY raa_update ON public.role_ai_access FOR UPDATE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())) WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='role_ai_access' AND policyname='raa_delete') THEN
    EXECUTE 'CREATE POLICY raa_delete ON public.role_ai_access FOR DELETE TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_raa_tenant_role ON public.role_ai_access(tenant_id, role_key);

-- AI usage logs
CREATE TABLE IF NOT EXISTS public.ai_capability_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  capability_key TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  tokens_used INT DEFAULT 0,
  request_payload JSONB,
  response_summary TEXT,
  status TEXT DEFAULT 'success',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_capability_usage_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='ai_capability_usage_logs' AND policyname='acul_select') THEN
    EXECUTE 'CREATE POLICY acul_select ON public.ai_capability_usage_logs FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='ai_capability_usage_logs' AND policyname='acul_insert') THEN
    EXECUTE 'CREATE POLICY acul_insert ON public.ai_capability_usage_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_acul_tenant_user ON public.ai_capability_usage_logs(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_acul_cap ON public.ai_capability_usage_logs(tenant_id, capability_key);

-- Permission change audit logs
CREATE TABLE IF NOT EXISTS public.permission_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  changed_by UUID NOT NULL,
  role_key TEXT,
  user_id UUID,
  permission_type TEXT NOT NULL,
  entity_key TEXT,
  old_value JSONB,
  new_value JSONB,
  change_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.permission_change_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='permission_change_logs' AND policyname='pcl_select') THEN
    EXECUTE 'CREATE POLICY pcl_select ON public.permission_change_logs FOR SELECT TO authenticated USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='permission_change_logs' AND policyname='pcl_insert') THEN
    EXECUTE 'CREATE POLICY pcl_insert ON public.permission_change_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pcl_tenant ON public.permission_change_logs(tenant_id, created_at DESC);

-- Seed data
INSERT INTO public.system_roles (role_name, role_type, description, is_editable, display_order) VALUES
  ('Super Admin', 'system', 'Full platform access', false, 1),
  ('Tenant Admin', 'system', 'Full tenant access, manage roles and billing', false, 2),
  ('Founder', 'system', 'Executive dashboard and full reporting', false, 3),
  ('Sales Manager', 'system', 'CRM + deals + forecast + AI sales tools', false, 4),
  ('Sales Executive', 'system', 'Own leads/deals + limited AI', true, 5),
  ('Delivery Manager', 'system', 'Projects + workload AI', true, 6),
  ('Delivery User', 'system', 'Tasks + time tracking', true, 7),
  ('Lead Partner', 'system', 'Add/view own leads only', true, 8),
  ('Client', 'system', 'View project + invoice status only', true, 9)
ON CONFLICT DO NOTHING;

INSERT INTO public.modules_master (module_key, module_name, category, display_order) VALUES
  ('dashboard', 'Dashboard', 'core_crm', 0),('leads', 'Leads', 'core_crm', 1),('deals', 'Deals', 'core_crm', 2),
  ('clients', 'Clients', 'core_crm', 3),('prospects', 'Prospects', 'core_crm', 4),('quotations', 'Quotations', 'core_crm', 5),
  ('calling_tracker', 'Calling Tracker', 'core_crm', 6),('incentives', 'Incentives', 'core_crm', 7),
  ('projects', 'Projects', 'delivery', 10),('tasks', 'Tasks', 'delivery', 11),('time_tracking', 'Time Tracking', 'delivery', 12),
  ('sla', 'Delivery SLA', 'delivery', 13),('documents', 'Documents', 'delivery', 14),
  ('reports', 'Reports & Analytics', 'intelligence', 20),('ai_insights', 'AI Insights', 'intelligence', 21),
  ('ai_prospecting', 'AI Prospecting', 'intelligence', 22),('ai_research', 'AI Research', 'intelligence', 23),
  ('board_dashboard', 'Investor/Board View', 'intelligence', 24),
  ('integration_center', 'Integration Center', 'administration', 30),('automations', 'Automations', 'administration', 31),
  ('audit_logs', 'Audit Logs', 'administration', 32),('settings', 'Settings', 'administration', 33),
  ('billing', 'Billing', 'administration', 34),('users_roles', 'Users & Roles', 'administration', 35)
ON CONFLICT (module_key) DO NOTHING;

INSERT INTO public.features_master (feature_key, feature_name, module_key, required_plan, display_order) VALUES
  ('quotation_approval', 'Quotation Approval Workflow', 'quotations', 'growth', 1),
  ('revenue_forecast', 'Revenue Forecast', 'reports', 'growth', 2),
  ('workflow_builder', 'Workflow Builder', 'automations', 'growth', 3),
  ('bulk_edit', 'Bulk Edit Records', 'leads', 'growth', 4),
  ('smart_filters', 'AI Smart Filters', 'leads', 'growth', 5),
  ('custom_fields', 'Custom Fields', 'settings', 'starter', 6),
  ('api_webhooks', 'API & Webhooks', 'integration_center', 'enterprise', 7),
  ('sla_enforcement', 'SLA Enforcement', 'sla', 'growth', 8),
  ('data_export', 'Data Export', 'reports', 'starter', 9),
  ('scheduled_reports', 'Scheduled Reports', 'reports', 'growth', 10),
  ('ai_deal_coach', 'AI Deal Coach', 'deals', 'growth', 11),
  ('ai_churn_prediction', 'AI Churn Prediction', 'clients', 'enterprise', 12),
  ('ai_pricing_optimizer', 'AI Pricing Optimizer', 'deals', 'growth', 13),
  ('ai_command_mode', 'AI Command Mode', 'dashboard', 'enterprise', 14),
  ('ai_revenue_guardian', 'AI Revenue Guardian', 'reports', 'enterprise', 15),
  ('territory_management', 'Territory Management', 'leads', 'enterprise', 16),
  ('white_label', 'White Label / Custom Branding', 'settings', 'enterprise', 17),
  ('sso_login', 'SSO Login', 'settings', 'enterprise', 18),
  ('advanced_audit', 'Advanced Audit Logs', 'audit_logs', 'enterprise', 19),
  ('client_portal', 'Client Portal', 'clients', 'growth', 20)
ON CONFLICT (feature_key) DO NOTHING;

INSERT INTO public.ai_capabilities_master (capability_key, capability_name, category, required_plan, display_order) VALUES
  ('ai_deal_coach', 'AI Deal Coach', 'sales_ai', 'growth', 1),
  ('ai_lead_scoring', 'AI Lead Scoring', 'sales_ai', 'growth', 2),
  ('ai_prospect_research', 'AI Prospect Research', 'sales_ai', 'growth', 3),
  ('ai_outreach_generator', 'AI Outreach Generator', 'sales_ai', 'growth', 4),
  ('ai_call_sentiment', 'AI Call Sentiment Analysis', 'sales_ai', 'enterprise', 5),
  ('ai_churn_prediction', 'AI Churn Prediction', 'revenue_ai', 'enterprise', 10),
  ('ai_pricing_recommendation', 'AI Pricing Recommendation', 'revenue_ai', 'growth', 11),
  ('ai_revenue_guardian', 'AI Revenue Guardian', 'revenue_ai', 'enterprise', 12),
  ('ai_executive_summary', 'AI Executive Summary', 'revenue_ai', 'growth', 13),
  ('ai_forecast_accuracy', 'AI Forecast Accuracy', 'revenue_ai', 'enterprise', 14),
  ('ai_workload_optimizer', 'AI Workload Optimizer', 'delivery_ai', 'enterprise', 20),
  ('ai_staffing_prediction', 'AI Staffing Prediction', 'delivery_ai', 'enterprise', 21),
  ('ai_sla_prediction', 'AI SLA Risk Prediction', 'delivery_ai', 'growth', 22),
  ('ai_command_mode', 'AI Command Mode', 'admin_ai', 'enterprise', 30),
  ('ai_auto_assign', 'AI Auto Assign', 'admin_ai', 'growth', 31),
  ('ai_enrichment', 'AI Data Enrichment', 'admin_ai', 'growth', 32)
ON CONFLICT (capability_key) DO NOTHING;
