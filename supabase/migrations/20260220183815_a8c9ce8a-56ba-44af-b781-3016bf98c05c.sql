
-- ─── Report Aggregation Functions ─────────────────────────────────────────────

-- 1. Delivery / Projects summary
CREATE OR REPLACE FUNCTION public.get_report_projects_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_projects', COUNT(*),
    'active_projects', COUNT(*) FILTER (WHERE status NOT IN ('completed', 'cancelled')),
    'completed_projects', COUNT(*) FILTER (WHERE status = 'completed'),
    'on_hold_projects', COUNT(*) FILTER (WHERE status = 'on_hold'),
    'cancelled_projects', COUNT(*) FILTER (WHERE status = 'cancelled'),
    'at_risk_projects', COUNT(*) FILTER (WHERE status = 'at_risk')
  ) INTO result
  FROM public.projects
  WHERE (is_deleted IS NULL OR is_deleted = false);
  RETURN result;
END;
$$;

-- 2. Tasks summary
CREATE OR REPLACE FUNCTION public.get_report_tasks_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_tasks', COUNT(*),
    'completed_tasks', COUNT(*) FILTER (WHERE status = 'done' OR status = 'completed'),
    'overdue_tasks', COUNT(*) FILTER (WHERE due_date < NOW() AND (status != 'done' AND status != 'completed')),
    'in_progress_tasks', COUNT(*) FILTER (WHERE status = 'in_progress')
  ) INTO result
  FROM public.tasks
  WHERE (is_deleted IS NULL OR is_deleted = false);
  RETURN result;
END;
$$;

-- 3. Communications summary (call logs)
CREATE OR REPLACE FUNCTION public.get_report_communications_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_calls', COUNT(*),
    'connected_calls', COUNT(*) FILTER (WHERE call_status = 'connected' OR call_outcome = 'connected'),
    'total_duration_mins', COALESCE(ROUND(SUM(duration_seconds::numeric) / 60, 1), 0),
    'avg_duration_mins', COALESCE(ROUND(AVG(duration_seconds::numeric) / 60, 2), 0)
  ) INTO result
  FROM public.call_logs
  WHERE created_at >= NOW() - INTERVAL '30 days';
  RETURN result;
END;
$$;

-- 4. Automation/Workflow summary
CREATE OR REPLACE FUNCTION public.get_report_automations_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_automations', COUNT(*),
    'active_automations', COUNT(*) FILTER (WHERE is_active = true),
    'total_executions', COALESCE(SUM(execution_count), 0),
    'avg_success_rate', COALESCE(ROUND(AVG(success_rate::numeric), 1), 0)
  ) INTO result
  FROM public.automations;
  RETURN result;
END;
$$;

-- 5. Incentives / commissions summary
CREATE OR REPLACE FUNCTION public.get_report_incentives_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_paid', COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0),
    'total_pending', COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0),
    'total_records', COUNT(*),
    'paid_records', COUNT(*) FILTER (WHERE status = 'paid')
  ) INTO result
  FROM public.incentive_payouts;
  RETURN result;
END;
$$;

-- 6. Security audit summary
CREATE OR REPLACE FUNCTION public.get_report_security_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'failed_logins', COUNT(*) FILTER (WHERE event_type = 'login_failed' OR event_type = 'password_reset_invalid_token'),
    'total_exports', COUNT(*) FILTER (WHERE event_type LIKE '%export%'),
    'permission_changes', COUNT(*) FILTER (WHERE event_type LIKE '%role%' OR event_type LIKE '%permission%'),
    'total_events_30d', COUNT(*)
  ) INTO result
  FROM public.security_audit_logs
  WHERE created_at >= NOW() - INTERVAL '30 days';
  RETURN result;
END;
$$;

-- 7. Activity summary (emails, calls, meetings etc.)
CREATE OR REPLACE FUNCTION public.get_report_activity_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_activities', COUNT(*),
    'calls', COUNT(*) FILTER (WHERE action_type = 'call' OR action_type = 'called'),
    'emails', COUNT(*) FILTER (WHERE action_type = 'email' OR action_type = 'emailed'),
    'meetings', COUNT(*) FILTER (WHERE action_type = 'meeting' OR action_type = 'met'),
    'notes', COUNT(*) FILTER (WHERE action_type = 'note')
  ) INTO result
  FROM public.activity_logs
  WHERE created_at >= NOW() - INTERVAL '30 days';
  RETURN result;
END;
$$;

-- 8. Client health summary
CREATE OR REPLACE FUNCTION public.get_report_client_health_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'healthy', COUNT(*) FILTER (WHERE health_score >= 80),
    'good', COUNT(*) FILTER (WHERE health_score >= 60 AND health_score < 80),
    'at_risk', COUNT(*) FILTER (WHERE health_score >= 40 AND health_score < 60),
    'critical', COUNT(*) FILTER (WHERE health_score < 40),
    'avg_health_score', COALESCE(ROUND(AVG(health_score::numeric), 1), 0),
    'total', COUNT(*)
  ) INTO result
  FROM public.account_health;
  RETURN result;
END;
$$;

-- 9. Top performers with revenue (join profiles + closures)
CREATE OR REPLACE FUNCTION public.get_report_top_performers(p_days integer DEFAULT 30)
RETURNS TABLE(
  user_id uuid,
  full_name text,
  total_leads bigint,
  closed_leads bigint,
  total_revenue numeric,
  conv_rate numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    p.full_name::text,
    COUNT(DISTINCT l.id) AS total_leads,
    COUNT(DISTINCT l.id) FILTER (WHERE l.call_status = 'closed') AS closed_leads,
    COALESCE(SUM(c.amount), 0) AS total_revenue,
    CASE WHEN COUNT(DISTINCT l.id) > 0
      THEN ROUND((COUNT(DISTINCT l.id) FILTER (WHERE l.call_status = 'closed')::numeric / COUNT(DISTINCT l.id)::numeric) * 100, 1)
      ELSE 0
    END AS conv_rate
  FROM public.profiles p
  LEFT JOIN public.leads l ON l.sales_executive_id = p.id
    AND (p_days = 0 OR l.created_at >= NOW() - (p_days || ' days')::interval)
    AND (l.deleted_at IS NULL)
  LEFT JOIN public.closures c ON c.sales_executive_id = p.id
    AND (p_days = 0 OR c.created_at >= NOW() - (p_days || ' days')::interval)
    AND (c.deleted_at IS NULL)
  WHERE p.is_active = true AND (p.is_deleted IS NULL OR p.is_deleted = false)
  GROUP BY p.id, p.full_name
  HAVING COUNT(DISTINCT l.id) > 0
  ORDER BY total_revenue DESC, closed_leads DESC
  LIMIT 10;
END;
$$;
