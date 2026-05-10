
-- Brand main table
CREATE TABLE public.client_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  client_id uuid,
  name text NOT NULL,
  slug text NOT NULL,
  logo_url text,
  favicon_url text,
  login_bg_url text,
  primary_color text NOT NULL DEFAULT '#4F46E5',
  secondary_color text NOT NULL DEFAULT '#7C3AED',
  accent_color text NOT NULL DEFAULT '#0EA5E9',
  font_family text NOT NULL DEFAULT 'Plus Jakarta Sans',
  theme_mode text NOT NULL DEFAULT 'light',
  button_radius text NOT NULL DEFAULT '0.5rem',
  sidebar_style text NOT NULL DEFAULT 'default',
  footer_text text,
  support_email text,
  support_phone text,
  address text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  welcome_text text,
  is_active boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);
CREATE INDEX idx_client_brands_tenant ON public.client_brands(tenant_id);
CREATE INDEX idx_client_brands_client ON public.client_brands(client_id);

-- Domains
CREATE TABLE public.client_brand_domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.client_brands(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  domain text NOT NULL,
  type text NOT NULL DEFAULT 'custom',
  verification_token text NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  dns_status text NOT NULL DEFAULT 'pending',
  ssl_status text NOT NULL DEFAULT 'pending',
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (domain)
);
CREATE INDEX idx_brand_domains_brand ON public.client_brand_domains(brand_id);
CREATE INDEX idx_brand_domains_tenant ON public.client_brand_domains(tenant_id);

-- Email templates
CREATE TABLE public.client_brand_email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.client_brands(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  template_key text NOT NULL,
  subject text NOT NULL,
  html_body text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  signature_html text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (brand_id, template_key)
);
CREATE INDEX idx_brand_email_tenant ON public.client_brand_email_templates(tenant_id);

-- Assets
CREATE TABLE public.client_brand_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.client_brands(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  kind text NOT NULL,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  mime text,
  size_bytes bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_brand_assets_brand ON public.client_brand_assets(brand_id);
CREATE INDEX idx_brand_assets_tenant ON public.client_brand_assets(tenant_id);

-- Trigger for updated_at
CREATE TRIGGER trg_client_brands_updated BEFORE UPDATE ON public.client_brands
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_client_brand_domains_updated BEFORE UPDATE ON public.client_brand_domains
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_client_brand_email_templates_updated BEFORE UPDATE ON public.client_brand_email_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.client_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_brand_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_brand_email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_brand_assets ENABLE ROW LEVEL SECURITY;

-- Helper: tenant_id of current user
-- Reuse existing get_user_tenant_id() if present
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_tenant_id') THEN
    CREATE OR REPLACE FUNCTION public.get_user_tenant_id()
    RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
      SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1
    $f$;
  END IF;
END$$;

-- RLS: SELECT for tenant members; mutate for admin/tenant_admin/founder
CREATE POLICY brands_select ON public.client_brands FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY brands_mutate ON public.client_brands FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'tenant_admin') OR
    public.has_role(auth.uid(), 'founder')
  ))
  WITH CHECK (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'tenant_admin') OR
    public.has_role(auth.uid(), 'founder')
  ));

CREATE POLICY brand_domains_select ON public.client_brand_domains FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY brand_domains_mutate ON public.client_brand_domains FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ))
  WITH CHECK (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ));

CREATE POLICY brand_emails_select ON public.client_brand_email_templates FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY brand_emails_mutate ON public.client_brand_email_templates FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ))
  WITH CHECK (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ));

CREATE POLICY brand_assets_select ON public.client_brand_assets FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY brand_assets_mutate ON public.client_brand_assets FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ))
  WITH CHECK (tenant_id = public.get_user_tenant_id() AND (
    public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
  ));

-- Storage bucket (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('client-branding', 'client-branding', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "client-branding public read" ON storage.objects FOR SELECT
  USING (bucket_id = 'client-branding');

CREATE POLICY "client-branding admin write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'client-branding' AND (
      public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
    )
  );

CREATE POLICY "client-branding admin update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'client-branding' AND (
      public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
    )
  );

CREATE POLICY "client-branding admin delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'client-branding' AND (
      public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder')
    )
  );
