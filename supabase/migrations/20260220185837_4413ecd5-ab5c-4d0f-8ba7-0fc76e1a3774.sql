
-- ============================================================
-- ZERO DATA MISMATCH & ENTERPRISE DATA GOVERNANCE SYSTEM
-- Migration Part 3: Schema-correct final version
-- ============================================================

-- ============================================================
-- SECTION 1: NEW ENUMS
-- ============================================================

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'deal_status_enum') THEN
    CREATE TYPE deal_status_enum AS ENUM ('open','negotiation','closed_won','closed_lost','on_hold');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'incentive_status_enum') THEN
    CREATE TYPE incentive_status_enum AS ENUM ('locked','unlocked','approved','paid','disputed');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'integrity_check_status') THEN
    CREATE TYPE integrity_check_status AS ENUM ('passed','failed','warning');
  END IF;
END $$;

-- ============================================================
-- SECTION 2: AI USAGE LOGS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action_type TEXT NOT NULL,
  ai_model TEXT,
  ai_version TEXT,
  confidence_score NUMERIC(5,2),
  is_ai_generated BOOLEAN DEFAULT true,
  manually_reviewed BOOLEAN DEFAULT false,
  input_payload JSONB,
  output_payload JSONB,
  tokens_used INTEGER,
  latency_ms INTEGER,
  was_overridden BOOLEAN DEFAULT false,
  override_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant isolation on ai_usage_logs" ON public.ai_usage_logs;
CREATE POLICY "Tenant isolation on ai_usage_logs"
  ON public.ai_usage_logs FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

-- ============================================================
-- SECTION 3: DATA INTEGRITY LOGS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS public.data_integrity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  check_type TEXT NOT NULL,
  check_name TEXT NOT NULL,
  status integrity_check_status NOT NULL DEFAULT 'passed',
  affected_count INTEGER DEFAULT 0,
  details JSONB,
  error_message TEXT,
  auto_fixed BOOLEAN DEFAULT false,
  ran_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.data_integrity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view integrity logs" ON public.data_integrity_logs;
CREATE POLICY "Admins can view integrity logs"
  ON public.data_integrity_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role IN ('admin','super_admin')
    )
  );

DROP POLICY IF EXISTS "System can insert integrity logs" ON public.data_integrity_logs;
CREATE POLICY "System can insert integrity logs"
  ON public.data_integrity_logs FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- SECTION 4: PERMISSION CHANGE LOGS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS public.permission_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  changed_by UUID NOT NULL,
  target_user_id UUID,
  target_role TEXT,
  action TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  reason TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.permission_change_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view permission logs" ON public.permission_change_logs;
CREATE POLICY "Admins can view permission logs"
  ON public.permission_change_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role IN ('admin','super_admin')
    )
  );

DROP POLICY IF EXISTS "System can insert permission logs" ON public.permission_change_logs;
CREATE POLICY "System can insert permission logs"
  ON public.permission_change_logs FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- SECTION 5: AI SAFETY COLUMNS
-- ============================================================

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS ai_version TEXT,
  ADD COLUMN IF NOT EXISTS ai_confidence_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS is_ai_enriched BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS manually_reviewed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_last_enriched_at TIMESTAMPTZ;

ALTER TABLE public.closures
  ADD COLUMN IF NOT EXISTS ai_version TEXT,
  ADD COLUMN IF NOT EXISTS ai_confidence_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS is_ai_generated BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS manually_reviewed BOOLEAN DEFAULT false;

-- ============================================================
-- SECTION 6: CONSTRAINTS
-- ============================================================

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'closures' AND constraint_name = 'closures_amount_positive'
  ) THEN
    ALTER TABLE public.closures ADD CONSTRAINT closures_amount_positive CHECK (amount > 0);
  END IF;
END $$;

-- ============================================================
-- SECTION 7: PERFORMANCE INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_leads_tenant ON public.leads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_created ON public.leads(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_is_archived ON public.leads(is_archived) WHERE is_archived = false;

CREATE INDEX IF NOT EXISTS idx_closures_tenant ON public.closures(tenant_id);
CREATE INDEX IF NOT EXISTS idx_closures_tenant_created ON public.closures(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_closures_payment_status ON public.closures(tenant_id, payment_status);
CREATE INDEX IF NOT EXISTS idx_closures_sales_exec ON public.closures(sales_executive_id);
CREATE INDEX IF NOT EXISTS idx_closures_is_archived ON public.closures(is_archived) WHERE is_archived = false;

CREATE INDEX IF NOT EXISTS idx_clients_tenant ON public.clients(tenant_id);
CREATE INDEX IF NOT EXISTS idx_clients_tenant_created ON public.clients(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clients_deleted ON public.clients(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_tenant ON public.projects(tenant_id);
CREATE INDEX IF NOT EXISTS idx_projects_tenant_status ON public.projects(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_projects_tenant_created ON public.projects(tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_profiles_tenant ON public.profiles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);
CREATE INDEX IF NOT EXISTS idx_ai_usage_tenant ON public.ai_usage_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_created ON public.ai_usage_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_integrity_logs_ran ON public.data_integrity_logs(ran_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_targets_tenant_user ON public.user_sales_targets(tenant_id, user_id);

-- ============================================================
-- SECTION 8: SECURE TENANT HELPER
-- ============================================================

CREATE OR REPLACE FUNCTION public.current_user_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- ============================================================
-- SECTION 9: DATABASE VIEWS (correct enum values)
-- call_status enum: not_connected, interested, call_back, closed, lost
-- ============================================================

CREATE OR REPLACE VIEW public.v_user_target_achievement AS
SELECT
  t.user_id,
  t.tenant_id,
  t.target_start_date,
  t.target_end_date,
  t.target_amount,
  t.target_period,
  t.is_active,
  COALESCE(SUM(c.amount), 0) AS achieved_amount,
  CASE
    WHEN t.target_amount > 0
    THEN ROUND((COALESCE(SUM(c.amount), 0) / t.target_amount) * 100, 2)
    ELSE 0
  END AS achievement_percentage,
  COUNT(c.id) AS deals_closed
FROM public.user_sales_targets t
LEFT JOIN public.closures c
  ON c.sales_executive_id = t.user_id
  AND c.tenant_id = t.tenant_id
  AND c.payment_status = 'received'
  AND c.is_archived = false
  AND (t.target_start_date IS NULL OR c.created_at::date >= t.target_start_date)
  AND (t.target_end_date IS NULL OR c.created_at::date <= t.target_end_date)
GROUP BY t.user_id, t.tenant_id, t.target_start_date, t.target_end_date,
         t.target_amount, t.target_period, t.is_active;

CREATE OR REPLACE VIEW public.v_revenue_summary AS
SELECT
  tenant_id,
  DATE_TRUNC('month', created_at) AS month,
  COUNT(*) AS total_deals,
  SUM(amount) AS total_revenue,
  SUM(CASE WHEN payment_status = 'received' THEN amount ELSE 0 END) AS collected_revenue,
  SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END) AS pending_revenue,
  ROUND(AVG(amount), 2) AS avg_deal_size,
  COUNT(CASE WHEN payment_status = 'received' THEN 1 END) AS paid_deals
FROM public.closures
WHERE is_archived = false
GROUP BY tenant_id, DATE_TRUNC('month', created_at);

-- V3: Lead conversion funnel — using correct call_status enum values
CREATE OR REPLACE VIEW public.v_lead_conversion_funnel AS
SELECT
  tenant_id,
  COUNT(*) AS total_leads,
  COUNT(CASE WHEN is_converted = true THEN 1 END) AS converted_leads,
  COUNT(CASE WHEN call_status = 'interested' THEN 1 END) AS interested_leads,
  COUNT(CASE WHEN call_status = 'lost' THEN 1 END) AS lost_leads,
  COUNT(CASE WHEN call_status = 'call_back' THEN 1 END) AS callback_leads,
  COUNT(CASE WHEN call_status = 'closed' THEN 1 END) AS closed_leads,
  COUNT(CASE WHEN call_status = 'not_connected' THEN 1 END) AS not_connected_leads,
  CASE
    WHEN COUNT(*) > 0
    THEN ROUND((COUNT(CASE WHEN is_converted = true THEN 1 END)::NUMERIC / COUNT(*)) * 100, 2)
    ELSE 0
  END AS conversion_rate_pct
FROM public.leads
WHERE is_archived = false
GROUP BY tenant_id;

CREATE OR REPLACE VIEW public.v_sales_executive_performance AS
SELECT
  c.sales_executive_id AS user_id,
  p.full_name,
  p.tenant_id,
  COUNT(c.id) AS total_deals,
  COALESCE(SUM(c.amount), 0) AS total_revenue,
  COALESCE(SUM(CASE WHEN c.payment_status = 'received' THEN c.amount ELSE 0 END), 0) AS collected_revenue,
  COUNT(CASE WHEN c.payment_status = 'received' THEN 1 END) AS paid_deals,
  ROUND(AVG(c.amount), 2) AS avg_deal_value
FROM public.closures c
JOIN public.profiles p ON p.id = c.sales_executive_id
WHERE c.is_archived = false
GROUP BY c.sales_executive_id, p.full_name, p.tenant_id;

CREATE OR REPLACE VIEW public.v_project_delivery_health AS
SELECT
  pj.tenant_id,
  COUNT(*) AS total_projects,
  COUNT(CASE WHEN pj.status = 'completed' THEN 1 END) AS completed_count,
  COUNT(CASE WHEN pj.status = 'active' THEN 1 END) AS active_count,
  COUNT(CASE WHEN pj.status = 'on_hold' THEN 1 END) AS on_hold_count,
  COUNT(CASE WHEN pj.status = 'cancelled' THEN 1 END) AS cancelled_count,
  COUNT(CASE WHEN pj.end_date IS NOT NULL AND pj.end_date < CURRENT_DATE
        AND pj.status NOT IN ('completed','cancelled') THEN 1 END) AS overdue_count,
  COALESCE(SUM(pj.budget), 0) AS total_budget
FROM public.projects pj
GROUP BY pj.tenant_id;

CREATE OR REPLACE VIEW public.v_client_lifetime_value AS
SELECT
  cl.id AS client_id,
  cl.business_name,
  cl.tenant_id,
  COUNT(DISTINCT c.id) AS total_deals,
  COALESCE(SUM(c.amount), 0) AS lifetime_value,
  COALESCE(SUM(CASE WHEN c.payment_status = 'received' THEN c.amount ELSE 0 END), 0) AS paid_value,
  MAX(c.created_at) AS last_deal_date,
  MIN(c.created_at) AS first_deal_date
FROM public.clients cl
LEFT JOIN public.closures c
  ON c.client_id = cl.id AND c.is_archived = false
WHERE cl.deleted_at IS NULL
GROUP BY cl.id, cl.business_name, cl.tenant_id;

-- ============================================================
-- SECTION 10: DUPLICATE PREVENTION TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.check_duplicate_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dup_count INTEGER;
BEGIN
  IF TG_TABLE_NAME = 'leads' AND NEW.mobile IS NOT NULL THEN
    SELECT COUNT(*) INTO dup_count
    FROM public.leads
    WHERE tenant_id = NEW.tenant_id
      AND mobile = NEW.mobile
      AND is_archived = false;
    IF dup_count > 0 THEN
      RAISE WARNING 'Potential duplicate lead: mobile % already exists in this tenant', NEW.mobile;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lead_duplicate_check ON public.leads;
CREATE TRIGGER trg_lead_duplicate_check
  BEFORE INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.check_duplicate_before_insert();

-- ============================================================
-- SECTION 11: AI FINANCIAL WRITE PROTECTION TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_ai_financial_override()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_ai_generated = true
     AND OLD.is_ai_generated = false
     AND NEW.amount IS DISTINCT FROM OLD.amount THEN
    RAISE EXCEPTION 'AI cannot directly modify deal amount. Use the recommendation flow instead.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_financial_protection ON public.closures;
CREATE TRIGGER trg_ai_financial_protection
  BEFORE UPDATE ON public.closures
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ai_financial_override();

-- ============================================================
-- SECTION 12: NIGHTLY INTEGRITY CHECK FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.run_data_integrity_check()
RETURNS TABLE(check_name TEXT, status TEXT, affected_count INTEGER, details TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  -- 1. Orphan closures
  SELECT COUNT(*) INTO v_count FROM public.closures c
  WHERE c.client_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.clients cl WHERE cl.id = c.client_id);
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('orphan_check', 'closures_orphan_client',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Closures referencing missing clients'));
  check_name := 'closures_orphan_client'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'Closures referencing missing clients'; RETURN NEXT;

  -- 2. Zero/negative amounts
  SELECT COUNT(*) INTO v_count FROM public.closures WHERE amount <= 0;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('constraint_check', 'closures_invalid_amount',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Deals with zero or negative amount'));
  check_name := 'closures_invalid_amount'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'Deals with zero or negative amount'; RETURN NEXT;

  -- 3. Leads without tenant
  SELECT COUNT(*) INTO v_count FROM public.leads WHERE tenant_id IS NULL;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('tenant_check', 'leads_no_tenant',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Leads missing tenant_id'));
  check_name := 'leads_no_tenant'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'Leads missing tenant_id'; RETURN NEXT;

  -- 4. Duplicate lead mobiles
  SELECT COUNT(*) INTO v_count FROM (
    SELECT tenant_id, mobile FROM public.leads
    WHERE mobile IS NOT NULL AND is_archived = false
    GROUP BY tenant_id, mobile HAVING COUNT(*) > 1
  ) dups;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('duplicate_check', 'leads_duplicate_mobile',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'warning'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Duplicate mobile numbers per tenant'));
  check_name := 'leads_duplicate_mobile'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'warning' END;
  affected_count := v_count; details := 'Duplicate mobile numbers per tenant'; RETURN NEXT;

  -- 5. Projects without tenant
  SELECT COUNT(*) INTO v_count FROM public.projects WHERE tenant_id IS NULL;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('tenant_check', 'projects_no_tenant',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Projects missing tenant_id'));
  check_name := 'projects_no_tenant'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'Projects missing tenant_id'; RETURN NEXT;

  -- 6. Paid deals without client
  SELECT COUNT(*) INTO v_count FROM public.closures
  WHERE payment_status = 'received' AND client_id IS NULL;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('business_rule', 'paid_deals_no_client',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'warning'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Paid deals with no client'));
  check_name := 'paid_deals_no_client'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'warning' END;
  affected_count := v_count; details := 'Paid deals with no client'; RETURN NEXT;

  -- 7. Orphan user roles
  SELECT COUNT(*) INTO v_count FROM public.user_roles ur
  WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = ur.user_id);
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('orphan_check', 'roles_no_profile',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'User roles with no matching profile'));
  check_name := 'roles_no_profile'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'User roles with no matching profile'; RETURN NEXT;

  -- 8. Closures without tenant
  SELECT COUNT(*) INTO v_count FROM public.closures WHERE tenant_id IS NULL;
  INSERT INTO public.data_integrity_logs(check_type, check_name, status, affected_count, details)
  VALUES ('tenant_check', 'closures_no_tenant',
    CASE WHEN v_count = 0 THEN 'passed'::integrity_check_status ELSE 'failed'::integrity_check_status END,
    v_count, jsonb_build_object('description', 'Deals missing tenant_id'));
  check_name := 'closures_no_tenant'; status := CASE WHEN v_count = 0 THEN 'passed' ELSE 'failed' END;
  affected_count := v_count; details := 'Deals missing tenant_id'; RETURN NEXT;

  RETURN;
END;
$$;

-- ============================================================
-- SECTION 13: GRANT PERMISSIONS
-- ============================================================

GRANT SELECT ON public.v_user_target_achievement TO authenticated;
GRANT SELECT ON public.v_revenue_summary TO authenticated;
GRANT SELECT ON public.v_lead_conversion_funnel TO authenticated;
GRANT SELECT ON public.v_sales_executive_performance TO authenticated;
GRANT SELECT ON public.v_project_delivery_health TO authenticated;
GRANT SELECT ON public.v_client_lifetime_value TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_data_integrity_check() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_tenant_id() TO authenticated;
