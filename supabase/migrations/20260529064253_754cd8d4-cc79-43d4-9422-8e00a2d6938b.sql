-- Visitor logs table
CREATE TABLE public.visitor_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  visitor_name text NOT NULL,
  company_name text,
  mobile text,
  email text,
  purpose_of_visit text,
  host_name text,
  host_user_id uuid,
  check_in_at timestamptz NOT NULL DEFAULT now(),
  check_out_at timestamptz,
  photo_url text,
  signature_url text,
  geo_address text,
  source text DEFAULT 'manual',
  source_upload_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_visitor_logs_tenant ON public.visitor_logs(tenant_id);
CREATE INDEX idx_visitor_logs_mobile ON public.visitor_logs(mobile);
CREATE INDEX idx_visitor_logs_checkin ON public.visitor_logs(check_in_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.visitor_logs TO authenticated;
GRANT ALL ON public.visitor_logs TO service_role;

ALTER TABLE public.visitor_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_select_visitor_logs" ON public.visitor_logs
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_insert_visitor_logs" ON public.visitor_logs
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_update_visitor_logs" ON public.visitor_logs
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_delete_visitor_logs" ON public.visitor_logs
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_visitor_logs_updated
  BEFORE UPDATE ON public.visitor_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Approval workflow fields on data_capture_uploads
ALTER TABLE public.data_capture_uploads
  ADD COLUMN IF NOT EXISTS requires_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approval_status text,
  ADD COLUMN IF NOT EXISTS approval_notes text,
  ADD COLUMN IF NOT EXISTS approved_by uuid,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_dcu_approval ON public.data_capture_uploads(approval_status) WHERE requires_approval = true;
