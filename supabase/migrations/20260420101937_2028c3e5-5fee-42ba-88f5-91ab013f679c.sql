-- ─────────────────────────────────────────────────────────────
-- Performance Dashboard: optimized RPC + supporting indexes
-- ─────────────────────────────────────────────────────────────

-- Indexes for fast aggregation
CREATE INDEX IF NOT EXISTS idx_closures_perf_assigned
  ON public.closures(assigned_to, is_archived, created_at)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_closures_perf_payment
  ON public.closures(payment_status, is_archived)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_targets_active_period
  ON public.user_sales_targets(user_id, target_start_date, target_end_date)
  WHERE is_active = true;

-- Single-call performance API
CREATE OR REPLACE FUNCTION public.get_team_performance(_tenant_id uuid DEFAULT NULL)
RETURNS TABLE (
  user_id uuid,
  name text,
  today_deals bigint,
  today_revenue numeric,
  monthly_deals bigint,
  monthly_revenue numeric,
  target_value numeric,
  achievement_percent numeric,
  status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH sales_users AS (
    SELECT DISTINCT ur.user_id, p.full_name AS name, p.tenant_id
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role IN ('sales_executive', 'admin', 'branch_manager')
      AND (_tenant_id IS NULL OR p.tenant_id = _tenant_id)
  ),
  closure_stats AS (
    SELECT
      c.assigned_to AS user_id,
      COUNT(*) FILTER (
        WHERE c.created_at::date = CURRENT_DATE
          AND c.payment_status IN ('paid','partial')
      ) AS today_deals,
      COALESCE(SUM(c.amount) FILTER (
        WHERE c.created_at::date = CURRENT_DATE
          AND c.payment_status IN ('paid','partial')
      ), 0) AS today_revenue,
      COUNT(*) FILTER (
        WHERE date_trunc('month', c.created_at) = date_trunc('month', CURRENT_DATE)
          AND c.payment_status IN ('paid','partial')
      ) AS monthly_deals,
      COALESCE(SUM(c.amount) FILTER (
        WHERE date_trunc('month', c.created_at) = date_trunc('month', CURRENT_DATE)
          AND c.payment_status IN ('paid','partial')
      ), 0) AS monthly_revenue
    FROM public.closures c
    WHERE c.is_archived = false
      AND c.deleted_at IS NULL
      AND (_tenant_id IS NULL OR c.tenant_id = _tenant_id)
    GROUP BY c.assigned_to
  ),
  active_targets AS (
    SELECT
      t.user_id,
      SUM(COALESCE(t.target_amount,0)
          + COALESCE(t.carried_forward_amount,0)
          + COALESCE(t.manual_adjustment,0)) AS target_value
    FROM public.user_sales_targets t
    WHERE t.is_active = true
      AND t.target_type = 'revenue'
      AND CURRENT_DATE BETWEEN t.target_start_date AND t.target_end_date
    GROUP BY t.user_id
  )
  SELECT
    su.user_id,
    su.name,
    COALESCE(cs.today_deals, 0)        AS today_deals,
    COALESCE(cs.today_revenue, 0)      AS today_revenue,
    COALESCE(cs.monthly_deals, 0)      AS monthly_deals,
    COALESCE(cs.monthly_revenue, 0)    AS monthly_revenue,
    at.target_value,
    CASE
      WHEN at.target_value IS NULL OR at.target_value = 0 THEN NULL
      ELSE ROUND( (COALESCE(cs.monthly_revenue,0) / at.target_value) * 100, 2)
    END AS achievement_percent,
    CASE
      WHEN at.target_value IS NULL OR at.target_value = 0 THEN 'no_target'
      WHEN (COALESCE(cs.monthly_revenue,0) / at.target_value) * 100 >= 100 THEN 'achieved'
      WHEN (COALESCE(cs.monthly_revenue,0) / at.target_value) * 100 >= 50  THEN 'in_progress'
      ELSE 'not_met'
    END AS status
  FROM sales_users su
  LEFT JOIN closure_stats  cs ON cs.user_id = su.user_id
  LEFT JOIN active_targets at ON at.user_id = su.user_id
  ORDER BY COALESCE(cs.monthly_revenue, 0) DESC, su.name;
$$;

REVOKE ALL ON FUNCTION public.get_team_performance(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_team_performance(uuid) TO authenticated;

-- Make sure realtime fires complete row payloads for the tables the dashboard listens to
ALTER TABLE public.closures REPLICA IDENTITY FULL;
ALTER TABLE public.user_sales_targets REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'closures'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.closures';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'user_sales_targets'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.user_sales_targets';
  END IF;
END $$;