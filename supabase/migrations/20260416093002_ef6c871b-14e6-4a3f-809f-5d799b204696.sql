
-- =============================================
-- STEP 1: Drop all dependent RLS policies
-- =============================================
DROP POLICY IF EXISTS "Leads role scoped select" ON public.leads;
DROP POLICY IF EXISTS "Tenant isolated leads UPDATE" ON public.leads;
DROP POLICY IF EXISTS "Tenant isolated leads INSERT" ON public.leads;
DROP POLICY IF EXISTS "Tenant isolated leads DELETE" ON public.leads;
DROP POLICY IF EXISTS "lead_partner_insert_leads" ON public.leads;
DROP POLICY IF EXISTS "lead_partner_select_own_leads" ON public.leads;
DROP POLICY IF EXISTS "lead_partner_update_own_leads" ON public.leads;
DROP POLICY IF EXISTS "tenant_delete" ON public.leads;
DROP POLICY IF EXISTS "tenant_insert" ON public.leads;
DROP POLICY IF EXISTS "tenant_update" ON public.leads;

DROP POLICY IF EXISTS "Tenant closures SELECT" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures UPDATE" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures INSERT" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures DELETE" ON public.closures;

DROP POLICY IF EXISTS "prospects_select_tenant" ON public.prospects;
DROP POLICY IF EXISTS "prospects_update_tenant" ON public.prospects;
DROP POLICY IF EXISTS "prospects_insert_tenant" ON public.prospects;
DROP POLICY IF EXISTS "prospects_delete_tenant" ON public.prospects;

-- =============================================
-- STEP 2: Drop dependent views
-- =============================================
DROP VIEW IF EXISTS public.performance_leaderboard CASCADE;
DROP VIEW IF EXISTS public.v_sales_executive_performance CASCADE;
DROP VIEW IF EXISTS public.v_user_target_achievement CASCADE;

-- =============================================
-- STEP 3: Add website field to leads
-- =============================================
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS website text;

-- =============================================
-- STEP 4: Rename columns
-- =============================================
ALTER TABLE public.leads RENAME COLUMN sales_executive_id TO assigned_to;
ALTER TABLE public.closures RENAME COLUMN sales_executive_id TO assigned_to;
ALTER TABLE public.prospects RENAME COLUMN assigned_sales_executive_id TO assigned_to;

-- =============================================
-- STEP 5: Drop secondary_user columns
-- =============================================
ALTER TABLE public.leads DROP COLUMN IF EXISTS secondary_user_id;
ALTER TABLE public.leads DROP COLUMN IF EXISTS secondary_user_access;
ALTER TABLE public.closures DROP COLUMN IF EXISTS secondary_user_id;
ALTER TABLE public.closures DROP COLUMN IF EXISTS secondary_user_access;

-- =============================================
-- STEP 6: Recreate Leads RLS policies
-- =============================================
CREATE POLICY "leads_select" ON public.leads
  FOR SELECT TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      created_by_user_id = auth.uid()
      OR created_by = auth.uid()
      OR assigned_to = auth.uid()
      OR partner_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM lead_assignments la
        WHERE la.lead_id = leads.id AND la.user_id = auth.uid()
      )
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'branch_manager')
      OR has_role(auth.uid(), 'sales_manager')
    )
  );

CREATE POLICY "leads_insert" ON public.leads
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "leads_update" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      created_by_user_id = auth.uid()
      OR created_by = auth.uid()
      OR assigned_to = auth.uid()
      OR EXISTS (
        SELECT 1 FROM lead_assignments la
        WHERE la.lead_id = leads.id AND la.user_id = auth.uid()
      )
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'sales_manager')
      OR has_role(auth.uid(), 'branch_manager')
    )
  );

CREATE POLICY "leads_delete" ON public.leads
  FOR DELETE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'sales_manager')
      OR has_role(auth.uid(), 'branch_manager')
    )
  );

-- Lead partner policies
CREATE POLICY "lead_partner_select" ON public.leads
  FOR SELECT TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND partner_id = auth.uid()
    AND has_role(auth.uid(), 'lead_partner')
  );

CREATE POLICY "lead_partner_insert" ON public.leads
  FOR INSERT TO authenticated
  WITH CHECK (
    tenant_id = get_user_tenant_id(auth.uid())
    AND has_role(auth.uid(), 'lead_partner')
  );

CREATE POLICY "lead_partner_update" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND partner_id = auth.uid()
    AND has_role(auth.uid(), 'lead_partner')
  );

-- =============================================
-- STEP 7: Recreate Closures RLS policies
-- =============================================
CREATE POLICY "closures_select" ON public.closures
  FOR SELECT TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      assigned_to = auth.uid()
      OR created_by = auth.uid()
      OR delivery_owner_id = auth.uid()
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'sales_manager')
      OR has_role(auth.uid(), 'branch_manager')
      OR has_role(auth.uid(), 'delivery')
      OR has_role(auth.uid(), 'delivery_manager')
      OR has_role(auth.uid(), 'accounts')
      OR has_role(auth.uid(), 'finance')
      OR has_role(auth.uid(), 'finance_manager')
    )
  );

CREATE POLICY "closures_insert" ON public.closures
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "closures_update" ON public.closures
  FOR UPDATE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      (assigned_to = auth.uid() AND is_locked = false)
      OR (created_by = auth.uid() AND is_locked = false)
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'sales_manager')
      OR has_role(auth.uid(), 'branch_manager')
    )
  );

CREATE POLICY "closures_delete" ON public.closures
  FOR DELETE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'founder')
      OR has_role(auth.uid(), 'tenant_admin')
      OR has_role(auth.uid(), 'sales_manager')
      OR has_role(auth.uid(), 'branch_manager')
    )
  );

-- =============================================
-- STEP 8: Recreate Prospects RLS policies
-- =============================================
CREATE POLICY "prospects_select" ON public.prospects
  FOR SELECT TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      is_manager_role(auth.uid())
      OR assigned_to = auth.uid()
      OR created_by_user_id = auth.uid()
      OR is_prospect_assignee(auth.uid(), id)
      OR (assigned_to IS NULL AND source = 'ai_auto_discovery')
    )
  );

CREATE POLICY "prospects_update" ON public.prospects
  FOR UPDATE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND (
      is_manager_role(auth.uid())
      OR assigned_to = auth.uid()
      OR created_by_user_id = auth.uid()
      OR is_prospect_assignee(auth.uid(), id)
    )
  );

CREATE POLICY "prospects_insert" ON public.prospects
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "prospects_delete" ON public.prospects
  FOR DELETE TO authenticated
  USING (
    tenant_id = get_user_tenant_id(auth.uid())
    AND is_manager_role(auth.uid())
  );

-- =============================================
-- STEP 9: Recreate views with assigned_to
-- =============================================
CREATE OR REPLACE VIEW public.performance_leaderboard AS
SELECT p.id AS user_id,
    p.full_name,
    p.avatar_url,
    ur.role,
    pb.id AS branch_id,
    pb.name AS branch_name,
    (COALESCE(( SELECT count(*) FROM closures c
          WHERE c.assigned_to = p.id AND c.payment_status = 'received' AND c.created_at >= date_trunc('month', CURRENT_DATE::timestamp with time zone)), 0))::integer AS monthly_deals_count,
    (COALESCE(( SELECT count(*) FROM closures c
          WHERE c.assigned_to = p.id AND c.payment_status = 'received' AND c.created_at >= CURRENT_DATE), 0))::integer AS today_deals_count,
    (COALESCE(( SELECT count(*) FROM leads l
          WHERE l.assigned_to = p.id AND l.created_at >= date_trunc('month', CURRENT_DATE::timestamp with time zone)), 0))::integer AS monthly_leads_count,
    (COALESCE(( SELECT count(*) FROM call_logs cl
          WHERE cl.caller_id = p.id AND cl.created_at >= CURRENT_DATE), 0))::integer AS today_calls_count,
    CASE WHEN (COALESCE(( SELECT count(*) FROM closures c
          WHERE c.assigned_to = p.id AND c.payment_status = 'received' AND c.created_at >= CURRENT_DATE), 0) >= 4) THEN true ELSE false END AS daily_target_met
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
LEFT JOIN branches pb ON pb.id = p.branch_id
WHERE ur.role = 'sales_executive' AND p.is_active = true AND p.lifecycle_state = 'active'
ORDER BY (COALESCE(( SELECT count(*) FROM closures c
          WHERE c.assigned_to = p.id AND c.payment_status = 'received' AND c.created_at >= date_trunc('month', CURRENT_DATE::timestamp with time zone)), 0))::integer DESC;

CREATE OR REPLACE VIEW public.v_sales_executive_performance AS
SELECT c.assigned_to AS user_id,
    p.full_name,
    p.tenant_id,
    count(c.id) AS total_deals,
    COALESCE(sum(c.amount), 0) AS total_revenue,
    COALESCE(sum(CASE WHEN c.payment_status = 'received' THEN c.amount ELSE 0 END), 0) AS collected_revenue,
    count(CASE WHEN c.payment_status = 'received' THEN 1 ELSE NULL END) AS paid_deals,
    round(avg(c.amount), 2) AS avg_deal_value
FROM closures c
JOIN profiles p ON p.id = c.assigned_to
WHERE c.is_archived = false
GROUP BY c.assigned_to, p.full_name, p.tenant_id;

CREATE OR REPLACE VIEW public.v_user_target_achievement AS
SELECT t.user_id,
    t.tenant_id,
    t.target_start_date,
    t.target_end_date,
    t.target_amount,
    t.target_period,
    t.is_active,
    COALESCE(sum(c.amount), 0) AS achieved_amount,
    CASE WHEN t.target_amount > 0 THEN round(((COALESCE(sum(c.amount), 0)::numeric / t.target_amount) * 100), 2) ELSE 0 END AS achievement_percentage,
    count(c.id) AS deals_closed
FROM user_sales_targets t
LEFT JOIN closures c ON c.assigned_to = t.user_id AND c.tenant_id = t.tenant_id AND c.payment_status = 'received' AND c.is_archived = false AND (t.target_start_date IS NULL OR c.created_at::date >= t.target_start_date) AND (t.target_end_date IS NULL OR c.created_at::date <= t.target_end_date)
GROUP BY t.user_id, t.tenant_id, t.target_start_date, t.target_end_date, t.target_amount, t.target_period, t.is_active;

-- =============================================
-- STEP 10: Update access check functions
-- =============================================
CREATE OR REPLACE FUNCTION public.check_lead_access(p_lead_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM leads
    WHERE id = p_lead_id
    AND (created_by_user_id = p_user_id OR assigned_to = p_user_id
      OR EXISTS (SELECT 1 FROM lead_assignments WHERE lead_id = p_lead_id AND user_id = p_user_id))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_access_lead(p_user_id uuid, p_lead_assigned_to text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p_lead_assigned_to IS NULL OR p_lead_assigned_to = p_user_id::text
    OR EXISTS (SELECT 1 FROM user_roles WHERE user_id = p_user_id AND role IN ('admin', 'tenant_admin', 'branch_manager', 'sales_manager'))
$$;
