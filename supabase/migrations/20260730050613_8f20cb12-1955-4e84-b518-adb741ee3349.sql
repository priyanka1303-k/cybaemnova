
ALTER FUNCTION public.validate_target_no_overlap() SET search_path = public;
ALTER FUNCTION public.notify_purchase_request_update() SET search_path = public;
ALTER FUNCTION public.touch_updated_at() SET search_path = public;
ALTER FUNCTION public.generate_agreement_number(uuid, agreement_type) SET search_path = public;
ALTER FUNCTION public.set_appraisal_updated_at() SET search_path = public;
ALTER FUNCTION public.fn_lock_paid_gst_invoice() SET search_path = public;
ALTER FUNCTION public.set_updated_at_timestamp() SET search_path = public;
CREATE OR REPLACE FUNCTION public.tg_ad_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
ALTER FUNCTION public.tg_ad_updated_at() SET search_path = public;
ALTER FUNCTION public.set_updated_at_agreements() SET search_path = public;

DO $$ BEGIN
  BEGIN
    EXECUTE 'CREATE POLICY "Authenticated users can read realtime messages" ON realtime.messages FOR SELECT TO authenticated USING (true)';
  EXCEPTION WHEN duplicate_object OR insufficient_privilege THEN NULL; END;
  BEGIN
    EXECUTE 'CREATE POLICY "Authenticated users can send realtime messages" ON realtime.messages FOR INSERT TO authenticated WITH CHECK (true)';
  EXCEPTION WHEN duplicate_object OR insufficient_privilege THEN NULL; END;
END $$;

DROP POLICY IF EXISTS "Allow service role full access on ad_oauth_states" ON public.ad_oauth_states;
CREATE POLICY "Service role manages ad_oauth_states"
  ON public.ad_oauth_states FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow service role full access on ad_platform_connections" ON public.ad_platform_connections;
CREATE POLICY "Service role manages ad_platform_connections"
  ON public.ad_platform_connections FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);
