
-- Fix Security Definer View issues by recreating as SECURITY INVOKER views
-- and tighten the permissive INSERT policies

-- ============================================================
-- Recreate views as SECURITY INVOKER (tenant RLS is enforced)
-- ============================================================

DROP VIEW IF EXISTS public.v_user_target_achievement;
DROP VIEW IF EXISTS public.v_revenue_summary;
DROP VIEW IF EXISTS public.v_lead_conversion_funnel;
DROP VIEW IF EXISTS public.v_sales_executive_performance;
DROP VIEW IF EXISTS public.v_project_delivery_health;
DROP VIEW IF EXISTS public.v_client_lifetime_value;

CREATE VIEW public.v_user_target_achievement
  WITH (security_invoker = on)
AS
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

CREATE VIEW public.v_revenue_summary
  WITH (security_invoker = on)
AS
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

CREATE VIEW public.v_lead_conversion_funnel
  WITH (security_invoker = on)
AS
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

CREATE VIEW public.v_sales_executive_performance
  WITH (security_invoker = on)
AS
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

CREATE VIEW public.v_project_delivery_health
  WITH (security_invoker = on)
AS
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

CREATE VIEW public.v_client_lifetime_value
  WITH (security_invoker = on)
AS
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
LEFT JOIN public.closures c ON c.client_id = cl.id AND c.is_archived = false
WHERE cl.deleted_at IS NULL
GROUP BY cl.id, cl.business_name, cl.tenant_id;

-- ============================================================
-- Fix permissive INSERT policies — scope to authenticated users
-- ============================================================

DROP POLICY IF EXISTS "System can insert integrity logs" ON public.data_integrity_logs;
CREATE POLICY "Authenticated can insert integrity logs"
  ON public.data_integrity_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "System can insert permission logs" ON public.permission_change_logs;
CREATE POLICY "Authenticated can insert permission logs"
  ON public.permission_change_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Re-grant view permissions
GRANT SELECT ON public.v_user_target_achievement TO authenticated;
GRANT SELECT ON public.v_revenue_summary TO authenticated;
GRANT SELECT ON public.v_lead_conversion_funnel TO authenticated;
GRANT SELECT ON public.v_sales_executive_performance TO authenticated;
GRANT SELECT ON public.v_project_delivery_health TO authenticated;
GRANT SELECT ON public.v_client_lifetime_value TO authenticated;
