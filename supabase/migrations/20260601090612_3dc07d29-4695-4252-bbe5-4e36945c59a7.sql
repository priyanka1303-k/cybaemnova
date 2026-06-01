
-- AI Marketing Studio: Phase 1 schema

-- Brand Kits
CREATE TABLE public.marketing_brand_kits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  logo_url TEXT,
  primary_color TEXT,
  secondary_color TEXT,
  accent_color TEXT,
  colors JSONB NOT NULL DEFAULT '[]'::jsonb,
  fonts JSONB NOT NULL DEFAULT '[]'::jsonb,
  guidelines TEXT,
  social_handles JSONB NOT NULL DEFAULT '{}'::jsonb,
  website TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_brand_kits_tenant ON public.marketing_brand_kits(tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_brand_kits TO authenticated;
GRANT ALL ON public.marketing_brand_kits TO service_role;
ALTER TABLE public.marketing_brand_kits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read brand kits" ON public.marketing_brand_kits
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant write brand kits" ON public.marketing_brand_kits
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant update brand kits" ON public.marketing_brand_kits
  FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant delete brand kits" ON public.marketing_brand_kits
  FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Marketing Assets (generated creatives)
CREATE TABLE public.marketing_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  title TEXT,
  prompt TEXT NOT NULL,
  enriched_prompt TEXT,
  asset_type TEXT NOT NULL DEFAULT 'social_post',
  platform TEXT,
  width INTEGER,
  height INTEGER,
  image_url TEXT,
  thumbnail_url TEXT,
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  brand_kit_id UUID REFERENCES public.marketing_brand_kits(id) ON DELETE SET NULL,
  campaign_id UUID,
  status TEXT NOT NULL DEFAULT 'draft',
  business_type TEXT,
  industry TEXT,
  target_audience TEXT,
  style TEXT,
  language TEXT DEFAULT 'en',
  model TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_marketing_assets_tenant ON public.marketing_assets(tenant_id);
CREATE INDEX idx_marketing_assets_platform ON public.marketing_assets(platform);
CREATE INDEX idx_marketing_assets_type ON public.marketing_assets(asset_type);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_assets TO authenticated;
GRANT ALL ON public.marketing_assets TO service_role;
ALTER TABLE public.marketing_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read assets" ON public.marketing_assets
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant insert assets" ON public.marketing_assets
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant update assets" ON public.marketing_assets
  FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant delete assets" ON public.marketing_assets
  FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Copy Generations (captions, ad copy, hashtags, emails, etc.)
CREATE TABLE public.marketing_copy_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  copy_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  output JSONB NOT NULL DEFAULT '{}'::jsonb,
  language TEXT DEFAULT 'en',
  platform TEXT,
  asset_id UUID REFERENCES public.marketing_assets(id) ON DELETE SET NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_copy_tenant ON public.marketing_copy_generations(tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_copy_generations TO authenticated;
GRANT ALL ON public.marketing_copy_generations TO service_role;
ALTER TABLE public.marketing_copy_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read copy" ON public.marketing_copy_generations
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant insert copy" ON public.marketing_copy_generations
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant delete copy" ON public.marketing_copy_generations
  FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Storage bucket for generated creatives (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('marketing-studio-assets', 'marketing-studio-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read marketing studio assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'marketing-studio-assets');

CREATE POLICY "Authenticated upload marketing studio assets"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'marketing-studio-assets');

CREATE POLICY "Authenticated update marketing studio assets"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'marketing-studio-assets');

CREATE POLICY "Authenticated delete marketing studio assets"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'marketing-studio-assets');

-- Updated_at trigger
CREATE TRIGGER trg_brand_kits_updated_at
  BEFORE UPDATE ON public.marketing_brand_kits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_marketing_assets_updated_at
  BEFORE UPDATE ON public.marketing_assets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
