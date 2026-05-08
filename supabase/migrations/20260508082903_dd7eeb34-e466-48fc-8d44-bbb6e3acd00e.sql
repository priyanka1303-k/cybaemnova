
ALTER TABLE public.pbx_settings
  ADD COLUMN IF NOT EXISTS auto_record boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS record_internal boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recording_retention_days integer NOT NULL DEFAULT 365,
  ADD COLUMN IF NOT EXISTS consent_required boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS storage_backend text NOT NULL DEFAULT 'supabase';

ALTER TABLE public.call_recordings
  ADD COLUMN IF NOT EXISTS transcription text,
  ADD COLUMN IF NOT EXISTS transcription_status text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS sentiment text,
  ADD COLUMN IF NOT EXISTS keywords text[],
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS recording_status text NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS retention_until timestamptz,
  ADD COLUMN IF NOT EXISTS consent_given boolean DEFAULT true;

DROP VIEW IF EXISTS public.pbx_settings_public;
CREATE VIEW public.pbx_settings_public AS
  SELECT id, tenant_id, pbx_host, sip_wss_url, sip_domain,
         default_outbound_caller_id, enabled, auto_record, record_internal,
         recording_retention_days, consent_required, storage_backend,
         created_at, updated_at
  FROM public.pbx_settings;
GRANT SELECT ON public.pbx_settings_public TO authenticated;

CREATE TABLE IF NOT EXISTS public.recording_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  recording_id uuid NOT NULL REFERENCES public.call_recordings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  action text NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rec_access_rec ON public.recording_access_logs(recording_id, created_at DESC);
ALTER TABLE public.recording_access_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rec_access_self_insert ON public.recording_access_logs;
CREATE POLICY rec_access_self_insert ON public.recording_access_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_current_tenant_id());

DROP POLICY IF EXISTS rec_access_admin_select ON public.recording_access_logs;
CREATE POLICY rec_access_admin_select ON public.recording_access_logs
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (
      user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'sales_manager'::app_role)
    )
  );

CREATE OR REPLACE FUNCTION public.set_recording_retention()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE days integer;
BEGIN
  SELECT recording_retention_days INTO days FROM public.pbx_settings
    WHERE tenant_id = NEW.tenant_id;
  IF days IS NULL THEN days := 365; END IF;
  IF days > 0 THEN
    NEW.retention_until := now() + (days || ' days')::interval;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_set_rec_retention ON public.call_recordings;
CREATE TRIGGER trg_set_rec_retention BEFORE INSERT ON public.call_recordings
  FOR EACH ROW EXECUTE FUNCTION public.set_recording_retention();

CREATE OR REPLACE FUNCTION public.cleanup_expired_recordings()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  WITH d AS (
    DELETE FROM public.call_recordings
    WHERE retention_until IS NOT NULL AND retention_until < now()
    RETURNING 1
  ) SELECT count(*) INTO n FROM d;
  RETURN n;
END $$;
