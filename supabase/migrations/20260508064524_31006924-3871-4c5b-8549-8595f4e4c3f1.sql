
DO $$ BEGIN
  CREATE TYPE telephony_direction AS ENUM ('inbound','outbound','internal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE telephony_call_status AS ENUM ('ringing','in_progress','completed','missed','failed','voicemail','busy','no_answer','canceled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.pbx_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL UNIQUE,
  pbx_host text,
  sip_wss_url text,
  sip_domain text,
  default_outbound_caller_id text,
  webhook_secret text NOT NULL DEFAULT encode(gen_random_bytes(24),'hex'),
  enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pbx_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pbx_settings_admin_all ON public.pbx_settings;
CREATE POLICY pbx_settings_admin_all ON public.pbx_settings
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_current_tenant_id()
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
    )
  );

CREATE OR REPLACE VIEW public.pbx_settings_public AS
  SELECT id, tenant_id, pbx_host, sip_wss_url, sip_domain,
         default_outbound_caller_id, enabled, created_at, updated_at
  FROM public.pbx_settings;
GRANT SELECT ON public.pbx_settings_public TO authenticated;

CREATE TABLE IF NOT EXISTS public.sip_extensions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  extension text NOT NULL,
  sip_password text NOT NULL,
  display_name text,
  outbound_caller_id text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, extension),
  UNIQUE (tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_sip_ext_tenant ON public.sip_extensions(tenant_id);
ALTER TABLE public.sip_extensions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sip_ext_self_select ON public.sip_extensions;
CREATE POLICY sip_ext_self_select ON public.sip_extensions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND tenant_id = public.get_current_tenant_id());

DROP POLICY IF EXISTS sip_ext_admin_all ON public.sip_extensions;
CREATE POLICY sip_ext_admin_all ON public.sip_extensions
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_current_tenant_id()
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
    )
  );

CREATE TABLE IF NOT EXISTS public.calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  pbx_call_id text,
  direction telephony_direction NOT NULL,
  from_number text,
  to_number text,
  from_extension text,
  to_extension text,
  agent_user_id uuid,
  lead_id uuid,
  deal_id uuid,
  client_id uuid,
  ticket_id uuid,
  status telephony_call_status NOT NULL DEFAULT 'ringing',
  duration_seconds integer NOT NULL DEFAULT 0,
  hangup_cause text,
  notes text,
  started_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_calls_tenant_started ON public.calls(tenant_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_calls_agent ON public.calls(agent_user_id);
CREATE INDEX IF NOT EXISTS idx_calls_pbx ON public.calls(pbx_call_id);
CREATE INDEX IF NOT EXISTS idx_calls_lead ON public.calls(lead_id);
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS calls_tenant_select ON public.calls;
CREATE POLICY calls_tenant_select ON public.calls
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (
      agent_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'sales_manager'::app_role)
      OR public.has_role(auth.uid(),'operations_manager'::app_role)
      OR public.has_role(auth.uid(),'it_manager'::app_role)
    )
  );

DROP POLICY IF EXISTS calls_self_insert ON public.calls;
CREATE POLICY calls_self_insert ON public.calls
  FOR INSERT TO authenticated
  WITH CHECK (
    tenant_id = public.get_current_tenant_id()
    AND (agent_user_id = auth.uid() OR agent_user_id IS NULL)
  );

DROP POLICY IF EXISTS calls_self_update ON public.calls;
CREATE POLICY calls_self_update ON public.calls
  FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (
      agent_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
    )
  );

CREATE TABLE IF NOT EXISTS public.call_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  call_id uuid NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  duration_seconds integer,
  size_bytes bigint,
  mime_type text DEFAULT 'audio/wav',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_recordings_call ON public.call_recordings(call_id);
ALTER TABLE public.call_recordings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS recordings_tenant_select ON public.call_recordings;
CREATE POLICY recordings_tenant_select ON public.call_recordings
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND EXISTS (
      SELECT 1 FROM public.calls c
      WHERE c.id = call_id
        AND (
          c.agent_user_id = auth.uid()
          OR public.has_role(auth.uid(),'admin'::app_role)
          OR public.has_role(auth.uid(),'tenant_admin'::app_role)
          OR public.has_role(auth.uid(),'founder'::app_role)
          OR public.has_role(auth.uid(),'sales_manager'::app_role)
          OR public.has_role(auth.uid(),'operations_manager'::app_role)
        )
    )
  );

CREATE TABLE IF NOT EXISTS public.call_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  call_id uuid NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  event_payload jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_events_call ON public.call_events(call_id, created_at);
ALTER TABLE public.call_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS call_events_tenant_select ON public.call_events;
CREATE POLICY call_events_tenant_select ON public.call_events
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_current_tenant_id());

DROP TRIGGER IF EXISTS trg_pbx_settings_updated ON public.pbx_settings;
CREATE TRIGGER trg_pbx_settings_updated BEFORE UPDATE ON public.pbx_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_sip_ext_updated ON public.sip_extensions;
CREATE TRIGGER trg_sip_ext_updated BEFORE UPDATE ON public.sip_extensions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_calls_updated ON public.calls;
CREATE TRIGGER trg_calls_updated BEFORE UPDATE ON public.calls
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.calls;
ALTER PUBLICATION supabase_realtime ADD TABLE public.call_events;

INSERT INTO storage.buckets (id, name, public)
VALUES ('call-recordings','call-recordings', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "call-recordings read" ON storage.objects;
CREATE POLICY "call-recordings read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'call-recordings'
    AND EXISTS (
      SELECT 1 FROM public.call_recordings r
      WHERE r.storage_path = name
        AND r.tenant_id = public.get_current_tenant_id()
    )
  );
