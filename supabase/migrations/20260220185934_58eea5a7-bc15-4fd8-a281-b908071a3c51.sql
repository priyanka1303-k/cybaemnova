
-- Fix pre-existing performance_leaderboard security definer view
CREATE OR REPLACE VIEW public.performance_leaderboard
  WITH (security_invoker = on)
AS
SELECT 
  p.id AS user_id,
  p.full_name,
  p.avatar_url,
  ur.role,
  pb.id AS branch_id,
  pb.name AS branch_name,
  (COALESCE((
    SELECT count(*) FROM closures c
    WHERE c.sales_executive_id = p.id 
      AND c.payment_status = 'received'
      AND c.created_at >= date_trunc('month', CURRENT_DATE::timestamptz)
  ), 0))::integer AS monthly_deals_count,
  (COALESCE((
    SELECT count(*) FROM closures c
    WHERE c.sales_executive_id = p.id 
      AND c.payment_status = 'received'
      AND c.created_at >= CURRENT_DATE
  ), 0))::integer AS today_deals_count,
  (COALESCE((
    SELECT count(*) FROM leads l
    WHERE l.sales_executive_id = p.id 
      AND l.created_at >= date_trunc('month', CURRENT_DATE::timestamptz)
  ), 0))::integer AS monthly_leads_count,
  (COALESCE((
    SELECT count(*) FROM call_logs cl
    WHERE cl.caller_id = p.id 
      AND cl.created_at >= CURRENT_DATE
  ), 0))::integer AS today_calls_count,
  CASE
    WHEN COALESCE((
      SELECT count(*) FROM closures c
      WHERE c.sales_executive_id = p.id 
        AND c.payment_status = 'received'
        AND c.created_at >= CURRENT_DATE
    ), 0) >= 4 THEN true
    ELSE false
  END AS daily_target_met
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
LEFT JOIN branches pb ON pb.id = p.branch_id
WHERE ur.role = 'sales_executive'
  AND p.is_active = true
  AND p.lifecycle_state = 'active'
ORDER BY monthly_deals_count DESC;

-- Tighten INSERT policies for audit tables:
-- data_integrity_logs: only authenticated users who are admin can insert directly
-- (the security definer function bypasses RLS anyway for nightly job)
DROP POLICY IF EXISTS "Authenticated can insert integrity logs" ON public.data_integrity_logs;
CREATE POLICY "Admin can insert integrity logs"
  ON public.data_integrity_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role IN ('admin','super_admin')
    )
    OR current_setting('role', true) IN ('service_role','postgres')
  );

DROP POLICY IF EXISTS "Authenticated can insert permission logs" ON public.permission_change_logs;
CREATE POLICY "Authenticated users can insert permission logs"
  ON public.permission_change_logs FOR INSERT
  TO authenticated
  WITH CHECK (changed_by = auth.uid());
