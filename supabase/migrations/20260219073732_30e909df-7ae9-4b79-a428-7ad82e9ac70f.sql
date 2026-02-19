
-- ============================================================
-- TENANT ORGANIZATION PROFILE & SETTINGS SYSTEM
-- ============================================================

-- 1. COMPANY PROFILE TABLE
CREATE TABLE IF NOT EXISTS public.tenant_organization_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  legal_name TEXT,
  industry TEXT,
  sub_industry TEXT,
  company_size TEXT,
  website TEXT,
  primary_email TEXT,
  primary_phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  postal_code TEXT,
  tax_id TEXT,
  gst_number TEXT,
  logo_url TEXT,
  brand_color_primary TEXT DEFAULT '#3B82F6',
  brand_color_secondary TEXT DEFAULT '#8B5CF6',
  time_zone TEXT DEFAULT 'Asia/Kolkata',
  currency TEXT DEFAULT 'INR',
  fiscal_year_start_month INT DEFAULT 4,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenant_org_profile_tenant_id ON public.tenant_organization_profile(tenant_id);

-- 2. ORGANIZATION SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.tenant_organization_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  default_pipeline_id UUID,
  default_currency TEXT DEFAULT 'INR',
  default_tax_percent NUMERIC(5,2) DEFAULT 18.00,
  invoice_prefix TEXT DEFAULT 'INV',
  quotation_prefix TEXT DEFAULT 'QT',
  auto_assign_leads BOOLEAN DEFAULT false,
  lead_assignment_strategy TEXT DEFAULT 'round_robin',
  enable_workflows BOOLEAN DEFAULT true,
  enable_ai BOOLEAN DEFAULT true,
  enable_integrations BOOLEAN DEFAULT true,
  enable_notifications BOOLEAN DEFAULT true,
  enable_partner_portal BOOLEAN DEFAULT false,
  storage_limit_mb INT DEFAULT 5120,
  max_users INT DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenant_org_settings_tenant_id ON public.tenant_organization_settings(tenant_id);

-- 3. AUDIT LOG TABLE
CREATE TABLE IF NOT EXISTS public.organization_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  changed_by UUID NOT NULL,
  field_changed TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_change_logs_tenant_id ON public.organization_change_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_org_change_logs_changed_at ON public.organization_change_logs(changed_at DESC);

-- 4. UPDATED_AT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_org_profile_updated_at ON public.tenant_organization_profile;
CREATE TRIGGER trg_tenant_org_profile_updated_at
  BEFORE UPDATE ON public.tenant_organization_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tenant_org_settings_updated_at ON public.tenant_organization_settings;
CREATE TRIGGER trg_tenant_org_settings_updated_at
  BEFORE UPDATE ON public.tenant_organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. ENABLE RLS
ALTER TABLE public.tenant_organization_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_change_logs ENABLE ROW LEVEL SECURITY;

-- 6. SECURITY DEFINER HELPERS (prevent RLS recursion)
CREATE OR REPLACE FUNCTION public.get_my_tenant_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Get current user's role from user_roles table (not profiles)
CREATE OR REPLACE FUNCTION public.get_my_app_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- 7. RLS POLICIES — tenant_organization_profile
DROP POLICY IF EXISTS "org_profile_select" ON public.tenant_organization_profile;
CREATE POLICY "org_profile_select"
  ON public.tenant_organization_profile
  FOR SELECT
  TO authenticated
  USING (tenant_id = public.get_my_tenant_id());

DROP POLICY IF EXISTS "org_profile_insert" ON public.tenant_organization_profile;
CREATE POLICY "org_profile_insert"
  ON public.tenant_organization_profile
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id = public.get_my_tenant_id()
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "org_profile_update" ON public.tenant_organization_profile;
CREATE POLICY "org_profile_update"
  ON public.tenant_organization_profile
  FOR UPDATE
  TO authenticated
  USING (tenant_id = public.get_my_tenant_id())
  WITH CHECK (
    tenant_id = public.get_my_tenant_id()
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

-- 8. RLS POLICIES — tenant_organization_settings
DROP POLICY IF EXISTS "org_settings_select" ON public.tenant_organization_settings;
CREATE POLICY "org_settings_select"
  ON public.tenant_organization_settings
  FOR SELECT
  TO authenticated
  USING (tenant_id = public.get_my_tenant_id());

DROP POLICY IF EXISTS "org_settings_insert" ON public.tenant_organization_settings;
CREATE POLICY "org_settings_insert"
  ON public.tenant_organization_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id = public.get_my_tenant_id()
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "org_settings_update" ON public.tenant_organization_settings;
CREATE POLICY "org_settings_update"
  ON public.tenant_organization_settings
  FOR UPDATE
  TO authenticated
  USING (tenant_id = public.get_my_tenant_id())
  WITH CHECK (
    tenant_id = public.get_my_tenant_id()
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

-- 9. RLS POLICIES — organization_change_logs
DROP POLICY IF EXISTS "org_change_logs_select" ON public.organization_change_logs;
CREATE POLICY "org_change_logs_select"
  ON public.organization_change_logs
  FOR SELECT
  TO authenticated
  USING (
    tenant_id = public.get_my_tenant_id()
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "org_change_logs_insert" ON public.organization_change_logs;
CREATE POLICY "org_change_logs_insert"
  ON public.organization_change_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id = public.get_my_tenant_id()
    AND changed_by = auth.uid()
  );

-- 10. STORAGE BUCKET for branding assets (tenant-isolated paths)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'org-branding',
  'org-branding',
  true,
  2097152,
  ARRAY['image/jpeg','image/png','image/webp','image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "org_branding_select_pub" ON storage.objects;
CREATE POLICY "org_branding_select_pub"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'org-branding');

DROP POLICY IF EXISTS "org_branding_insert" ON storage.objects;
CREATE POLICY "org_branding_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'org-branding'
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "org_branding_update" ON storage.objects;
CREATE POLICY "org_branding_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'org-branding'
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "org_branding_delete" ON storage.objects;
CREATE POLICY "org_branding_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'org-branding'
    AND public.get_my_app_role() IN ('admin', 'super_admin')
  );
