
-- 1. client_sessions table
CREATE TABLE IF NOT EXISTS public.client_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT UNIQUE NOT NULL,
  identifier TEXT NOT NULL,
  closure_id UUID REFERENCES public.closures(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  is_revoked BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_client_sessions_token ON public.client_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_client_sessions_expires ON public.client_sessions(expires_at);
ALTER TABLE public.client_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "No client access to sessions" ON public.client_sessions;
CREATE POLICY "No client access to sessions" ON public.client_sessions FOR ALL USING (false) WITH CHECK (false);

-- 2. Add salt column to client_otp_tokens; lock down RLS
ALTER TABLE public.client_otp_tokens ADD COLUMN IF NOT EXISTS salt TEXT;
DROP POLICY IF EXISTS "Auth users manage OTP tokens" ON public.client_otp_tokens;
DROP POLICY IF EXISTS "System can manage OTP tokens" ON public.client_otp_tokens;
DROP POLICY IF EXISTS "System can manage tokens" ON public.client_otp_tokens;
CREATE POLICY "Deny all client access to OTP tokens" ON public.client_otp_tokens FOR ALL USING (false) WITH CHECK (false);

-- 3. security_invoker on remaining views
ALTER VIEW public.performance_leaderboard SET (security_invoker = on);
ALTER VIEW public.v_sales_executive_performance SET (security_invoker = on);
ALTER VIEW public.v_user_target_achievement SET (security_invoker = on);

-- 4. Privatize client-logos bucket
UPDATE storage.buckets SET public = false WHERE id = 'client-logos';
DROP POLICY IF EXISTS "Anyone can view logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their logos" ON storage.objects;
CREATE POLICY "Authenticated users can upload client logos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'client-logos');
CREATE POLICY "Authenticated users can view client logos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'client-logos');
CREATE POLICY "Authenticated users can update client logos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'client-logos');

-- 5. Tighten overly-permissive policies. Edge functions use service role which bypasses RLS.
-- audit_logs
DROP POLICY IF EXISTS "System can create audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.audit_logs;
CREATE POLICY "Deny client writes to audit_logs" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (false);

-- notifications: allow users to manage only their own; service role inserts via bypass
DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
CREATE POLICY "Deny direct notification inserts" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (false);

-- client_feedback
DROP POLICY IF EXISTS "System can manage feedback" ON public.client_feedback;
CREATE POLICY "Deny direct feedback writes" ON public.client_feedback
  FOR ALL TO authenticated USING (false) WITH CHECK (false);

-- sla_alerts
DROP POLICY IF EXISTS "System can insert alerts" ON public.sla_alerts;
CREATE POLICY "Deny direct sla_alert inserts" ON public.sla_alerts
  FOR INSERT TO authenticated WITH CHECK (false);

-- ai_coaching_suggestions
DROP POLICY IF EXISTS "System can manage coaching" ON public.ai_coaching_suggestions;
DROP POLICY IF EXISTS "System can manage coaching/predictions" ON public.ai_coaching_suggestions;
CREATE POLICY "Deny direct coaching writes" ON public.ai_coaching_suggestions
  FOR ALL TO authenticated USING (false) WITH CHECK (false);

-- ai_performance_predictions
DROP POLICY IF EXISTS "System can manage predictions" ON public.ai_performance_predictions;
DROP POLICY IF EXISTS "System can manage coaching/predictions" ON public.ai_performance_predictions;
CREATE POLICY "Deny direct prediction writes" ON public.ai_performance_predictions
  FOR ALL TO authenticated USING (false) WITH CHECK (false);

-- incentive_audit_logs
DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.incentive_audit_logs;
CREATE POLICY "Deny direct incentive_audit_logs writes" ON public.incentive_audit_logs
  FOR INSERT TO authenticated WITH CHECK (false);

-- client_details (only via portal/edge function)
DROP POLICY IF EXISTS "System can manage client details" ON public.client_details;
DROP POLICY IF EXISTS "System can manage details" ON public.client_details;

-- delivery_sla
DROP POLICY IF EXISTS "System can create SLA entries" ON public.delivery_sla;
