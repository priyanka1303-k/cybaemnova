
-- Zoho People connection (one row per tenant)
CREATE TABLE public.zoho_people_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  client_id TEXT,
  client_secret TEXT,
  data_center TEXT NOT NULL DEFAULT 'com',
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  auto_sync_employees BOOLEAN NOT NULL DEFAULT true,
  auto_sync_attendance BOOLEAN NOT NULL DEFAULT true,
  sync_interval_minutes INTEGER NOT NULL DEFAULT 60,
  connection_status TEXT NOT NULL DEFAULT 'disconnected',
  last_employee_sync_at TIMESTAMPTZ,
  last_attendance_sync_at TIMESTAMPTZ,
  last_error TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.zoho_people_connections TO authenticated;
GRANT ALL ON public.zoho_people_connections TO service_role;

ALTER TABLE public.zoho_people_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members can view zoho conn"
  ON public.zoho_people_connections FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "admins manage zoho conn insert"
  ON public.zoho_people_connections FOR INSERT TO authenticated
  WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder'))
  );

CREATE POLICY "admins manage zoho conn update"
  ON public.zoho_people_connections FOR UPDATE TO authenticated
  USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder'))
  );

CREATE POLICY "admins manage zoho conn delete"
  ON public.zoho_people_connections FOR DELETE TO authenticated
  USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- Sync logs
CREATE TABLE public.zoho_people_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  connection_id UUID REFERENCES public.zoho_people_connections(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  direction TEXT NOT NULL,
  status TEXT NOT NULL,
  records_processed INTEGER NOT NULL DEFAULT 0,
  records_created INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_zoho_sync_logs_tenant ON public.zoho_people_sync_logs(tenant_id, started_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.zoho_people_sync_logs TO authenticated;
GRANT ALL ON public.zoho_people_sync_logs TO service_role;

ALTER TABLE public.zoho_people_sync_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members view zoho sync logs"
  ON public.zoho_people_sync_logs FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "service can insert zoho sync logs"
  ON public.zoho_people_sync_logs FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Map column on hr_employees
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS zoho_employee_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_hr_employees_tenant_zoho
  ON public.hr_employees(tenant_id, zoho_employee_id) WHERE zoho_employee_id IS NOT NULL;

-- HR attendance table for Zoho-synced attendance (keyed by employee, separate from technician_attendance)
CREATE TABLE IF NOT EXISTS public.hr_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  status TEXT,
  total_hours NUMERIC,
  source TEXT NOT NULL DEFAULT 'manual',
  external_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, attendance_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_attendance TO authenticated;
GRANT ALL ON public.hr_attendance TO service_role;

ALTER TABLE public.hr_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members view hr attendance"
  ON public.hr_attendance FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "tenant members manage hr attendance"
  ON public.hr_attendance FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Trigger to keep updated_at fresh
CREATE TRIGGER trg_zoho_conn_updated BEFORE UPDATE ON public.zoho_people_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_hr_attendance_updated BEFORE UPDATE ON public.hr_attendance
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
