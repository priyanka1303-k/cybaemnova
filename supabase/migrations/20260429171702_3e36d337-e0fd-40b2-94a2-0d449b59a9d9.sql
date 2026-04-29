-- Performance history RPC: snapshot of leaderboard / forecast for any past month.
-- Returns per-user metrics: monthly_revenue, target_value, achievement_percent,
-- forecast_revenue (= monthly_revenue at month end, since past), rank, status.
-- Recurring deals (monthly/quarterly/yearly/custom) are counted at full total_value.

CREATE OR REPLACE FUNCTION public.get_team_performance_history(
  _tenant_id UUID DEFAULT NULL,
  _month DATE DEFAULT date_trunc('month', CURRENT_DATE)::date
)
RETURNS TABLE(
  user_id UUID,
  name TEXT,
  monthly_deals BIGINT,
  monthly_revenue NUMERIC,
  target_value NUMERIC,
  achievement_percent NUMERIC,
  forecast_revenue NUMERIC,
  forecast_percent NUMERIC,
  rank INTEGER,
  status TEXT,
  period_start DATE,
  period_end DATE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant UUID;
  v_start DATE;
  v_end DATE;
BEGIN
  v_tenant := COALESCE(_tenant_id, public.get_user_tenant_id());
  v_start := date_trunc('month', _month)::date;
  v_end := (v_start + INTERVAL '1 month - 1 day')::date;

  RETURN QUERY
  WITH closure_stats AS (
    SELECT
      c.assigned_to AS uid,
      COUNT(*) FILTER (
        WHERE (COALESCE(c.payment_type::text,'one_time') IN ('monthly','quarterly','yearly','custom')
               AND COALESCE(c.total_value,0) > 0)
            OR c.payment_status::text IN ('paid','partial')
      )::BIGINT AS deals,
      COALESCE(SUM(
        CASE
          WHEN COALESCE(c.payment_type::text,'one_time') IN ('monthly','quarterly','yearly','custom')
               AND COALESCE(c.total_value,0) > 0
            THEN c.total_value
          WHEN c.payment_status::text = 'paid' THEN COALESCE(c.amount, 0)
          WHEN c.payment_status::text = 'partial' THEN COALESCE((
            SELECT SUM(pm.received_amount)
            FROM public.payment_milestones pm
            WHERE pm.closure_id = c.id
          ), 0)
          ELSE 0
        END
      ), 0) AS revenue
    FROM public.closures c
    WHERE c.tenant_id = v_tenant
      AND COALESCE(c.is_archived, false) = false
      AND c.created_at::date BETWEEN v_start AND v_end
    GROUP BY c.assigned_to
  ),
  active_targets AS (
    SELECT
      t.user_id AS uid,
      SUM(COALESCE(t.target_amount,0)
          + COALESCE(t.carried_forward_amount,0)
          + COALESCE(t.manual_adjustment,0)) AS target_value
    FROM public.user_sales_targets t
    WHERE t.tenant_id = v_tenant
      AND t.target_type = 'revenue'
      AND daterange(t.target_start_date, t.target_end_date, '[]')
          && daterange(v_start, v_end, '[]')
    GROUP BY t.user_id
  ),
  combined AS (
    SELECT
      p.id AS uid,
      p.full_name AS uname,
      COALESCE(cs.deals, 0)::BIGINT AS deals,
      COALESCE(cs.revenue, 0) AS revenue,
      at.target_value,
      CASE
        WHEN at.target_value IS NULL OR at.target_value = 0 THEN NULL
        ELSE ROUND((COALESCE(cs.revenue,0) / at.target_value) * 100, 2)
      END AS achv
    FROM public.profiles p
    LEFT JOIN closure_stats cs ON cs.uid = p.id
    LEFT JOIN active_targets at ON at.uid = p.id
    WHERE p.tenant_id = v_tenant
      AND (cs.uid IS NOT NULL OR at.uid IS NOT NULL)
  )
  SELECT
    c.uid,
    c.uname,
    c.deals,
    c.revenue,
    c.target_value,
    c.achv,
    c.revenue AS forecast_revenue,    -- past month: actual = forecast
    c.achv   AS forecast_percent,
    ROW_NUMBER() OVER (
      ORDER BY
        CASE WHEN c.target_value IS NULL OR c.target_value = 0 THEN 1 ELSE 0 END,
        c.achv DESC NULLS LAST,
        c.revenue DESC
    )::INTEGER AS rank,
    CASE
      WHEN c.target_value IS NULL OR c.target_value = 0 THEN 'no_target'
      WHEN c.achv >= 100 THEN 'achieved'
      WHEN c.achv >= 50  THEN 'in_progress'
      WHEN c.achv > 0    THEN 'at_risk'
      ELSE 'not_met'
    END AS status,
    v_start AS period_start,
    v_end   AS period_end
  FROM combined c
  ORDER BY rank;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_team_performance_history(UUID, DATE) TO authenticated;

-- Lightweight helper: list months that actually have closure data (for the picker)
CREATE OR REPLACE FUNCTION public.get_performance_history_months(
  _tenant_id UUID DEFAULT NULL
)
RETURNS TABLE(month_start DATE)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT date_trunc('month', c.created_at)::date AS month_start
  FROM public.closures c
  WHERE c.tenant_id = COALESCE(_tenant_id, public.get_user_tenant_id())
    AND COALESCE(c.is_archived, false) = false
  ORDER BY month_start DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_performance_history_months(UUID) TO authenticated;