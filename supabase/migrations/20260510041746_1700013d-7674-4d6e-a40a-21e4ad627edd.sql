
-- WebAuthn credentials
CREATE TABLE IF NOT EXISTS public.webauthn_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  credential_id text NOT NULL UNIQUE,
  public_key text NOT NULL,
  counter bigint NOT NULL DEFAULT 0,
  device_label text,
  transports text[],
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.webauthn_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users manage own webauthn"
ON public.webauthn_credentials FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));

-- Geo-fence on visits
ALTER TABLE public.field_service_visits
  ADD COLUMN IF NOT EXISTS geofence_lat double precision,
  ADD COLUMN IF NOT EXISTS geofence_lng double precision,
  ADD COLUMN IF NOT EXISTS geofence_radius_m integer DEFAULT 200,
  ADD COLUMN IF NOT EXISTS check_in_within_geofence boolean;

-- Alert acknowledgements (audit log on top of it_alerts)
CREATE TABLE IF NOT EXISTS public.alert_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  alert_id uuid NOT NULL REFERENCES public.it_alerts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('ack','resolve','escalate','comment')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.alert_acknowledgements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members read alert acks"
ON public.alert_acknowledgements FOR SELECT
USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "users insert own alert acks"
ON public.alert_acknowledgements FOR INSERT
WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE INDEX IF NOT EXISTS idx_alert_acks_alert ON public.alert_acknowledgements(alert_id);
CREATE INDEX IF NOT EXISTS idx_alert_acks_tenant ON public.alert_acknowledgements(tenant_id);
CREATE INDEX IF NOT EXISTS idx_webauthn_user ON public.webauthn_credentials(user_id);
