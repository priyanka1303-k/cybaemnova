
DO $$ BEGIN
  CREATE TYPE public.data_capture_doc_type AS ENUM (
    'business_card','invoice','resume','visitor_form','customer_form','other'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.data_capture_status AS ENUM (
    'pending','processing','extracted','verified','approved','rejected','failed'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.data_capture_target_module AS ENUM (
    'lead','prospect','contact','customer','deal','vendor','candidate','employee','visitor','asset_owner','project_contact','custom'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS public.data_capture_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  uploaded_by UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_url TEXT,
  file_type TEXT,
  file_size BIGINT,
  doc_type public.data_capture_doc_type NOT NULL DEFAULT 'other',
  status public.data_capture_status NOT NULL DEFAULT 'pending',
  ocr_text TEXT,
  ocr_confidence NUMERIC(5,2),
  ocr_engine TEXT DEFAULT 'tesseract',
  extracted_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  missing_fields TEXT[] DEFAULT ARRAY[]::TEXT[],
  geo_lat NUMERIC(10,7),
  geo_lng NUMERIC(10,7),
  geo_address TEXT,
  captured_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dcu_tenant ON public.data_capture_uploads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_dcu_uploader ON public.data_capture_uploads(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_dcu_status ON public.data_capture_uploads(status);
CREATE INDEX IF NOT EXISTS idx_dcu_doc_type ON public.data_capture_uploads(doc_type);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.data_capture_uploads TO authenticated;
GRANT ALL ON public.data_capture_uploads TO service_role;

ALTER TABLE public.data_capture_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dcu_select_tenant" ON public.data_capture_uploads
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcu_insert_self" ON public.data_capture_uploads
  FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid()
    AND tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcu_update_own" ON public.data_capture_uploads
  FOR UPDATE TO authenticated
  USING (uploaded_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "dcu_delete_own" ON public.data_capture_uploads
  FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role));

CREATE TRIGGER trg_dcu_updated_at
  BEFORE UPDATE ON public.data_capture_uploads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.data_capture_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id UUID NOT NULL REFERENCES public.data_capture_uploads(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  target_module public.data_capture_target_module NOT NULL,
  target_record_id UUID,
  action TEXT NOT NULL DEFAULT 'create',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dcr_upload ON public.data_capture_records(upload_id);
CREATE INDEX IF NOT EXISTS idx_dcr_tenant ON public.data_capture_records(tenant_id);
CREATE INDEX IF NOT EXISTS idx_dcr_target ON public.data_capture_records(target_module, target_record_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.data_capture_records TO authenticated;
GRANT ALL ON public.data_capture_records TO service_role;

ALTER TABLE public.data_capture_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dcr_select_tenant" ON public.data_capture_records
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcr_insert_self" ON public.data_capture_records
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid()
    AND tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcr_delete_admin" ON public.data_capture_records
  FOR DELETE TO authenticated
  USING (created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role));

INSERT INTO storage.buckets (id, name, public)
VALUES ('data-capture', 'data-capture', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "dc_storage_select_tenant" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'data-capture'
    AND (storage.foldername(name))[1] IN (
      SELECT tenant_id::text FROM public.tenant_memberships WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "dc_storage_insert_self" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'data-capture'
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND (storage.foldername(name))[1] IN (
      SELECT tenant_id::text FROM public.tenant_memberships WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "dc_storage_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'data-capture'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
