DROP FUNCTION IF EXISTS public.get_team_performance(uuid);

CREATE OR REPLACE FUNCTION public.get_team_performance(_tenant_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(
   user_id uuid,
   name text,
   today_deals bigint,
   today_revenue numeric,
   monthly_deals bigint,
   monthly_revenue numeric,
   target_value numeric,
   achievement_percent numeric,
   forecast_revenue numeric,
   forecast_percent numeric,
   rank integer,
   status text
 )
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH sales_users AS (
    SELECT DISTINCT ur.user_id, p.full_name AS name, p.tenant_id
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role IN ('sales_executive', 'admin', 'branch_manager')
      AND (_tenant_id IS NULL OR p.tenant_id = _tenant_id)
  ),
  eligible_closures AS (
    SELECT
      c.*,
      -- Effective revenue: for recurring deals use total_value (full contract value),
      -- otherwise fall back to amount.
      CASE
        WHEN COALESCE(c.payment_type::text, 'one_time') IN ('monthly','quarterly','yearly','custom')
             AND COALESCE(c.total_value, 0) > 0
          THEN c.total_value
        ELSE COALESCE(c.amount, 0)
      END AS effective_amount
    FROM public.closures c
    WHERE c.is_archived = false
      AND c.deleted_at IS NULL
      AND (_tenant_id IS NULL OR c.tenant_id = _tenant_id)
      AND (
        c.payment_status IN ('paid','partial')
        OR COALESCE(c.payment_type::text, 'one_time') = 'one_time'
      )
  ),
  closure_stats AS (
    SELECT
      c.assigned_to AS user_id,
      COUNT(*) FILTER (WHERE c.created_at::date = CURRENT_DATE) AS today_deals,
      COALESCE(SUM(c.effective_amount) FILTER (WHERE c.created_at::date = CURRENT_DATE), 0) AS today_revenue,
      COUNT(*) FILTER (WHERE date_trunc('month', c.created_at) = date_trunc('month', CURRENT_DATE)) AS monthly_deals,
      COALESCE(SUM(c.effective_amount) FILTER (WHERE date_trunc('month', c.created_at) = date_trunc('month', CURRENT_DATE)), 0) AS monthly_revenue
    FROM eligible_closures c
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
  ),
  period AS (
    SELECT
      EXTRACT(DAY FROM CURRENT_DATE)::int AS day_of_month,
      EXTRACT(DAY FROM (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month - 1 day'))::int AS days_in_month
  ),
  combined AS (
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
        ELSE ROUND((COALESCE(cs.monthly_revenue,0) / at.target_value) * 100, 2)
      END AS achievement_percent,
      ROUND(
        (COALESCE(cs.monthly_revenue,0) / GREATEST((SELECT day_of_month FROM period),1))
          * (SELECT days_in_month FROM period),
        2
      ) AS forecast_revenue
    FROM sales_users su
    LEFT JOIN closure_stats  cs ON cs.user_id = su.user_id
    LEFT JOIN active_targets at ON at.user_id = su.user_id
  )
  SELECT
    c.user_id,
    c.name,
    c.today_deals,
    c.today_revenue,
    c.monthly_deals,
    c.monthly_revenue,
    c.target_value,
    c.achievement_percent,
    c.forecast_revenue,
    CASE
      WHEN c.target_value IS NULL OR c.target_value = 0 THEN NULL
      ELSE ROUND((c.forecast_revenue / c.target_value) * 100, 2)
    END AS forecast_percent,
    RANK() OVER (
      ORDER BY
        CASE WHEN c.target_value IS NULL OR c.target_value = 0 THEN 1 ELSE 0 END,
        c.achievement_percent DESC NULLS LAST,
        c.monthly_revenue DESC
    )::int AS rank,
    CASE
      WHEN c.target_value IS NULL OR c.target_value = 0 THEN 'no_target'
      WHEN c.achievement_percent >= 100 THEN 'achieved'
      WHEN c.achievement_percent >= 50  THEN 'in_progress'
      WHEN c.achievement_percent > 0    THEN 'at_risk'
      ELSE 'not_met'
    END AS status
  FROM combined c
  ORDER BY rank, c.name;
$function$;