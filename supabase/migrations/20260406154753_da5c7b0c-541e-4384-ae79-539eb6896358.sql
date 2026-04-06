
-- Email signatures table (per-user)
CREATE TABLE public.email_signatures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id TEXT,
  signature_name TEXT NOT NULL DEFAULT 'Default',
  display_name TEXT,
  designation TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  logo_url TEXT,
  photo_url TEXT,
  brand_color TEXT DEFAULT '#0A66C2',
  font_family TEXT DEFAULT 'Inter',
  layout_style TEXT DEFAULT 'modern' CHECK (layout_style IN ('classic', 'modern', 'compact')),
  is_default BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, signature_name)
);

-- Email branding table (per-tenant, company level)
CREATE TABLE public.email_branding (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  company_name TEXT,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#0A66C2',
  secondary_color TEXT DEFAULT '#F5F5F5',
  font_family TEXT DEFAULT 'Inter',
  header_style TEXT DEFAULT 'logo_name' CHECK (header_style IN ('logo_only', 'logo_name', 'name_only')),
  footer_style TEXT DEFAULT 'signature_address' CHECK (footer_style IN ('signature_only', 'address_only', 'signature_address', 'minimal')),
  email_width INTEGER DEFAULT 600,
  footer_text TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id)
);

-- RLS
ALTER TABLE public.email_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_branding ENABLE ROW LEVEL SECURITY;

-- Signatures: users can manage their own
CREATE POLICY "Users can view own signatures" ON public.email_signatures
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own signatures" ON public.email_signatures
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own signatures" ON public.email_signatures
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own signatures" ON public.email_signatures
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Branding: all authenticated users in tenant can read, admins can write
CREATE POLICY "Authenticated users can view branding" ON public.email_branding
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage branding" ON public.email_branding
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin')
  ) WITH CHECK (
    public.has_role(auth.uid(), 'admin')
  );
