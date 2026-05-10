
-- Mobile devices
CREATE TABLE IF NOT EXISTS public.mobile_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  device_fingerprint text NOT NULL,
  device_label text,
  platform text,
  user_agent text,
  app_version text,
  last_seen_at timestamptz DEFAULT now(),
  trusted boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_fingerprint)
);
ALTER TABLE public.mobile_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own devices" ON public.mobile_devices FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));

-- Mobile audit log
CREATE TABLE IF NOT EXISTS public.mobile_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb,
  ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mobile_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user inserts own audit" ON public.mobile_audit_log FOR INSERT
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant members read audit" ON public.mobile_audit_log FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_mobile_audit_user ON public.mobile_audit_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mobile_audit_tenant ON public.mobile_audit_log(tenant_id, created_at DESC);

-- Chat attachments
CREATE TABLE IF NOT EXISTS public.tech_chat_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  message_id uuid,
  thread_id uuid,
  uploader_id uuid NOT NULL,
  file_url text NOT NULL,
  file_name text,
  file_type text,
  file_size_bytes bigint,
  duration_seconds numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tech_chat_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant members read chat files" ON public.tech_chat_attachments FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "uploader writes chat files" ON public.tech_chat_attachments FOR INSERT
  WITH CHECK (uploader_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));

-- Mobile approvals: typed flows
ALTER TABLE public.mobile_approvals
  ADD COLUMN IF NOT EXISTS approval_type text DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS policy_notes text;

-- Field visits: travel tracking
ALTER TABLE public.field_service_visits
  ADD COLUMN IF NOT EXISTS travel_distance_m integer,
  ADD COLUMN IF NOT EXISTS travel_duration_min integer;
