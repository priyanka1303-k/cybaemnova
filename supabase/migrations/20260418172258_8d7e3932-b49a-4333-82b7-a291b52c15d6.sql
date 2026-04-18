-- Extend tenant_organization_profile with legal fields needed for agreements
ALTER TABLE public.tenant_organization_profile
  ADD COLUMN IF NOT EXISTS cin_number text,
  ADD COLUMN IF NOT EXISTS pan_number text,
  ADD COLUMN IF NOT EXISTS registered_address text,
  ADD COLUMN IF NOT EXISTS corporate_address text,
  ADD COLUMN IF NOT EXISTS authorized_signatory_name text,
  ADD COLUMN IF NOT EXISTS authorized_signatory_designation text,
  ADD COLUMN IF NOT EXISTS signature_image_url text,
  ADD COLUMN IF NOT EXISTS company_stamp_url text;

-- Storage bucket for generated agreement PDFs (private, signed URLs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('agreement-pdfs', 'agreement-pdfs', false)
ON CONFLICT (id) DO NOTHING;

-- RLS for agreement-pdfs bucket: tenant-scoped via filename prefix `<tenant_id>/...`
DROP POLICY IF EXISTS "Tenant members read agreement pdfs" ON storage.objects;
CREATE POLICY "Tenant members read agreement pdfs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'agreement-pdfs'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);

DROP POLICY IF EXISTS "Service writes agreement pdfs" ON storage.objects;
CREATE POLICY "Service writes agreement pdfs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'agreement-pdfs'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);

DROP POLICY IF EXISTS "Service updates agreement pdfs" ON storage.objects;
CREATE POLICY "Service updates agreement pdfs"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'agreement-pdfs'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);

-- Reuse tenant-assets bucket for logos/signature/stamp if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('tenant-assets', 'tenant-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read tenant assets" ON storage.objects;
CREATE POLICY "Public read tenant assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'tenant-assets');

DROP POLICY IF EXISTS "Tenant admins write tenant assets" ON storage.objects;
CREATE POLICY "Tenant admins write tenant assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'tenant-assets'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);

DROP POLICY IF EXISTS "Tenant admins update tenant assets" ON storage.objects;
CREATE POLICY "Tenant admins update tenant assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'tenant-assets'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);

DROP POLICY IF EXISTS "Tenant admins delete tenant assets" ON storage.objects;
CREATE POLICY "Tenant admins delete tenant assets"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'tenant-assets'
  AND (storage.foldername(name))[1] = get_user_tenant_id(auth.uid())::text
);