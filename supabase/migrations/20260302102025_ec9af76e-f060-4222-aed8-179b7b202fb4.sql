
-- ============================================================
-- 1. PLANS MASTER – Global plan catalog
-- ============================================================
CREATE TABLE IF NOT EXISTS public.plans_master (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_key text NOT NULL UNIQUE,
  plan_name text NOT NULL,
  description text,
  monthly_price_per_user numeric NOT NULL DEFAULT 0,
  yearly_price_per_user numeric NOT NULL DEFAULT 0,
  max_users integer NOT NULL DEFAULT 5,
  max_projects integer,
  max_storage_mb integer,
  max_ai_tokens integer,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plans_master ENABLE ROW LEVEL SECURITY;

-- Super admins (no tenant) can manage; everyone can read active plans
CREATE POLICY "Anyone can read active plans"
  ON public.plans_master FOR SELECT
  USING (is_active = true);

CREATE POLICY "Super admins manage plans"
  ON public.plans_master FOR ALL
  USING (public.has_role(auth.uid(), 'super_admin'));

-- ============================================================
-- 2. PLAN FEATURES MASTER – Global feature catalog
-- ============================================================
CREATE TABLE IF NOT EXISTS public.plan_features_master (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key text NOT NULL UNIQUE,
  feature_name text NOT NULL,
  module_key text,
  category text NOT NULL DEFAULT 'general',
  description text,
  is_core_feature boolean NOT NULL DEFAULT false,
  limit_type text, -- 'users','projects','storage','ai_tokens','api_calls', null=boolean
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_features_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read features"
  ON public.plan_features_master FOR SELECT
  USING (true);

CREATE POLICY "Super admins manage features"
  ON public.plan_features_master FOR ALL
  USING (public.has_role(auth.uid(), 'super_admin'));

-- ============================================================
-- 3. PLAN FEATURE MAPPING – Which plan gets which feature
-- ============================================================
CREATE TABLE IF NOT EXISTS public.plan_feature_mapping (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.plans_master(id) ON DELETE CASCADE,
  feature_id uuid NOT NULL REFERENCES public.plan_features_master(id) ON DELETE CASCADE,
  is_enabled boolean NOT NULL DEFAULT true,
  limit_value integer, -- null = unlimited / boolean
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(plan_id, feature_id)
);

ALTER TABLE public.plan_feature_mapping ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read plan mappings"
  ON public.plan_feature_mapping FOR SELECT
  USING (true);

CREATE POLICY "Super admins manage plan mappings"
  ON public.plan_feature_mapping FOR ALL
  USING (public.has_role(auth.uid(), 'super_admin'));

-- ============================================================
-- 4. ADD plan_id FK to tenant_subscriptions
-- ============================================================
ALTER TABLE public.tenant_subscriptions
  ADD COLUMN IF NOT EXISTS plan_id uuid REFERENCES public.plans_master(id),
  ADD COLUMN IF NOT EXISTS user_limit integer DEFAULT 5,
  ADD COLUMN IF NOT EXISTS storage_limit_mb integer DEFAULT 500,
  ADD COLUMN IF NOT EXISTS ai_token_limit integer DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- ============================================================
-- 5. FEATURE USAGE LOGS – Track consumption
-- ============================================================
CREATE TABLE IF NOT EXISTS public.feature_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  feature_key text NOT NULL,
  usage_value numeric NOT NULL DEFAULT 1,
  period text NOT NULL DEFAULT 'monthly', -- 'daily','monthly','yearly'
  period_start date NOT NULL DEFAULT date_trunc('month', now())::date,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb
);

ALTER TABLE public.feature_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can read own usage"
  ON public.feature_usage_logs FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "System can insert usage"
  ON public.feature_usage_logs FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Super admins read all usage"
  ON public.feature_usage_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'super_admin'));

-- ============================================================
-- 6. Helper function: check_plan_feature
-- Returns true if the tenant's active plan includes the feature
-- ============================================================
CREATE OR REPLACE FUNCTION public.check_plan_feature(
  _tenant_id uuid,
  _feature_key text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tenant_subscriptions ts
    JOIN public.plan_feature_mapping pfm ON pfm.plan_id = ts.plan_id
    JOIN public.plan_features_master pf ON pf.id = pfm.feature_id
    WHERE ts.tenant_id = _tenant_id
      AND ts.is_active = true
      AND pfm.is_enabled = true
      AND pf.feature_key = _feature_key
      AND pf.is_active = true
  );
$$;

-- ============================================================
-- 7. Helper function: get_plan_feature_limit
-- Returns the limit_value for a tenant's feature, null = unlimited
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_plan_feature_limit(
  _tenant_id uuid,
  _feature_key text
)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pfm.limit_value
  FROM public.tenant_subscriptions ts
  JOIN public.plan_feature_mapping pfm ON pfm.plan_id = ts.plan_id
  JOIN public.plan_features_master pf ON pf.id = pfm.feature_id
  WHERE ts.tenant_id = _tenant_id
    AND ts.is_active = true
    AND pfm.is_enabled = true
    AND pf.feature_key = _feature_key
    AND pf.is_active = true
  LIMIT 1;
$$;

-- ============================================================
-- 8. Helper function: get_feature_usage_current
-- Returns current period usage for a feature
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_feature_usage_current(
  _tenant_id uuid,
  _feature_key text,
  _period text DEFAULT 'monthly'
)
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(usage_value), 0)
  FROM public.feature_usage_logs
  WHERE tenant_id = _tenant_id
    AND feature_key = _feature_key
    AND period = _period
    AND period_start = CASE
      WHEN _period = 'daily' THEN CURRENT_DATE
      WHEN _period = 'monthly' THEN date_trunc('month', now())::date
      WHEN _period = 'yearly' THEN date_trunc('year', now())::date
      ELSE date_trunc('month', now())::date
    END;
$$;

-- ============================================================
-- 9. Trigger: auto-update updated_at
-- ============================================================
CREATE TRIGGER update_plans_master_updated_at
  BEFORE UPDATE ON public.plans_master
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_plan_feature_mapping_updated_at
  BEFORE UPDATE ON public.plan_feature_mapping
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 10. Seed default plans
-- ============================================================
INSERT INTO public.plans_master (plan_key, plan_name, description, monthly_price_per_user, yearly_price_per_user, max_users, max_projects, max_storage_mb, max_ai_tokens, display_order) VALUES
  ('starter', 'Starter', 'Essential CRM with core features', 1999, 1899, 10, 5, 500, 100, 1),
  ('growth', 'Growth', 'Advanced features for growing teams', 3499, 3299, 50, 25, 2000, 1000, 2),
  ('enterprise', 'Enterprise', 'Full platform access with unlimited features', 5999, 5699, 500, -1, 10000, 10000, 3)
ON CONFLICT (plan_key) DO NOTHING;

-- ============================================================
-- 11. Seed default features
-- ============================================================
INSERT INTO public.plan_features_master (feature_key, feature_name, module_key, category, is_core_feature, limit_type, display_order) VALUES
  -- Core features
  ('leads_management', 'Leads Management', 'leads', 'core', true, null, 1),
  ('deals_pipeline', 'Deals Pipeline', 'deals', 'core', true, null, 2),
  ('calling_tracker', 'Calling Tracker', 'calling_tracker', 'core', true, null, 3),
  ('quotations', 'Quotations', 'quotations', 'core', true, null, 4),
  ('task_management', 'Task Management', 'tasks', 'core', true, null, 5),
  ('client_management', 'Client Management', 'clients', 'core', true, null, 6),
  ('basic_reports', 'Basic Reports', 'reports', 'core', true, null, 7),
  -- Growth features
  ('ai_prospecting', 'AI Prospecting', 'ai_prospecting', 'ai', false, 'ai_tokens', 10),
  ('ai_sales_assistant', 'AI Sales Assistant', 'ai_pricing', 'ai', false, 'ai_tokens', 11),
  ('ai_predictions', 'AI Predictions', 'ai_dashboard', 'ai', false, 'ai_tokens', 12),
  ('automation_workflows', 'Automation & Workflows', 'automations', 'automation', false, null, 15),
  ('advanced_quotation', 'Advanced Quotation', 'quotation_advanced', 'billing', false, null, 16),
  ('delivery_management', 'Delivery Management', 'delivery', 'delivery', false, null, 20),
  ('sprint_management', 'Sprint Management', 'agile', 'delivery', false, null, 21),
  ('burndown_chart', 'Burndown Chart', 'agile', 'delivery', false, null, 22),
  ('time_tracking', 'Time Tracking', 'delivery', 'delivery', false, null, 23),
  ('kpi_engine', 'KPI Engine', 'delivery', 'delivery', false, null, 24),
  -- Enterprise features
  ('communication_suite', 'Communication Suite', 'whatsapp', 'communication', false, null, 30),
  ('incentives_performance', 'Incentives & Performance', 'incentives', 'performance', false, null, 31),
  ('support_itil', 'Support & ITIL', 'support', 'support', false, null, 32),
  ('security_enterprise', 'Security & Backup', 'backup', 'security', false, null, 33),
  ('integrations_pack', 'Integrations Pack', 'integrations', 'integration', false, null, 34),
  ('partner_portal', 'Partner Portal', 'partner_portal', 'enterprise', false, null, 35),
  ('advanced_analytics', 'Advanced Analytics', 'analytics', 'enterprise', false, null, 36),
  ('user_seats', 'User Seats', null, 'limits', false, 'users', 40),
  ('project_limit', 'Project Limit', null, 'limits', false, 'projects', 41),
  ('storage_limit', 'Storage', null, 'limits', false, 'storage', 42),
  ('ai_token_limit', 'AI Token Limit', null, 'limits', false, 'ai_tokens', 43)
ON CONFLICT (feature_key) DO NOTHING;

-- ============================================================
-- 12. Seed plan-feature mappings
-- ============================================================
DO $$
DECLARE
  _starter_id uuid;
  _growth_id uuid;
  _enterprise_id uuid;
  _feature record;
BEGIN
  SELECT id INTO _starter_id FROM public.plans_master WHERE plan_key = 'starter';
  SELECT id INTO _growth_id FROM public.plans_master WHERE plan_key = 'growth';
  SELECT id INTO _enterprise_id FROM public.plans_master WHERE plan_key = 'enterprise';

  -- All plans get core features
  FOR _feature IN SELECT id, feature_key, is_core_feature, category, limit_type FROM public.plan_features_master
  LOOP
    -- STARTER: core features + limits
    IF _feature.is_core_feature THEN
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
    ELSIF _feature.feature_key = 'user_seats' THEN
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, true, 10) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, 50) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, 500) ON CONFLICT DO NOTHING;
    ELSIF _feature.feature_key = 'project_limit' THEN
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, true, 5) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, 25) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, null) ON CONFLICT DO NOTHING; -- unlimited
    ELSIF _feature.feature_key = 'storage_limit' THEN
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, true, 500) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, 2000) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, 10000) ON CONFLICT DO NOTHING;
    ELSIF _feature.feature_key = 'ai_token_limit' THEN
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, true, 100) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, 1000) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, 10000) ON CONFLICT DO NOTHING;
    ELSIF _feature.category IN ('ai', 'automation', 'delivery', 'billing') THEN
      -- Growth + Enterprise
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, false, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
    ELSIF _feature.category IN ('communication', 'performance', 'support', 'security', 'integration', 'enterprise') THEN
      -- Enterprise only
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_starter_id, _feature.id, false, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_growth_id, _feature.id, false, null) ON CONFLICT DO NOTHING;
      INSERT INTO public.plan_feature_mapping (plan_id, feature_id, is_enabled, limit_value) VALUES (_enterprise_id, _feature.id, true, null) ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;
