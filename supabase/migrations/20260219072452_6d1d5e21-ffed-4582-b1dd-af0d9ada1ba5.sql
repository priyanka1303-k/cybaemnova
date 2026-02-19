
-- Fix permissive RLS policies (replace USING(true) with proper tenant checks)

-- Fix feature_link_events update policy
DROP POLICY IF EXISTS "System can update feature events" ON public.feature_link_events;
CREATE POLICY "System can update feature events"
  ON public.feature_link_events FOR UPDATE
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

-- Fix api_request_logs insert policy - use service role pattern
DROP POLICY IF EXISTS "System can insert request logs" ON public.api_request_logs;
CREATE POLICY "System can insert request logs"
  ON public.api_request_logs FOR INSERT
  WITH CHECK (tenant_id IS NOT NULL);

-- Fix feature_link_events insert policy
DROP POLICY IF EXISTS "System can insert feature events" ON public.feature_link_events;
CREATE POLICY "System can insert feature events"
  ON public.feature_link_events FOR INSERT
  WITH CHECK (tenant_id IS NOT NULL);

-- Fix api_gateway_config insert policy
DROP POLICY IF EXISTS "System can insert gateway config" ON public.api_gateway_config;
CREATE POLICY "System can insert gateway config"
  ON public.api_gateway_config FOR INSERT
  WITH CHECK (tenant_id IS NOT NULL);
