
CREATE TABLE public.marketing_landing_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  template TEXT NOT NULL DEFAULT 'hero-form',
  headline TEXT,
  subheadline TEXT,
  hero_image_url TEXT,
  cta_label TEXT DEFAULT 'Get Started',
  cta_url TEXT,
  body_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  form_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  theme JSONB NOT NULL DEFAULT '{}'::jsonb,
  meta_title TEXT,
  meta_description TEXT,
  og_image_url TEXT,
  tracking_pixels JSONB NOT NULL DEFAULT '{}'::jsonb,
  campaign_id UUID,
  form_id UUID,
  views_count INTEGER NOT NULL DEFAULT 0,
  submissions_count INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);

CREATE INDEX idx_mlp_tenant ON public.marketing_landing_pages(tenant_id);
CREATE INDEX idx_mlp_status ON public.marketing_landing_pages(status);
CREATE INDEX idx_mlp_slug ON public.marketing_landing_pages(slug);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_landing_pages TO authenticated;
GRANT SELECT ON public.marketing_landing_pages TO anon;
GRANT ALL ON public.marketing_landing_pages TO service_role;

ALTER TABLE public.marketing_landing_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view landing pages"
  ON public.marketing_landing_pages FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Public can view published landing pages"
  ON public.marketing_landing_pages FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY "Tenant members can insert landing pages"
  ON public.marketing_landing_pages FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant members can update landing pages"
  ON public.marketing_landing_pages FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant members can delete landing pages"
  ON public.marketing_landing_pages FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_mlp_updated_at
  BEFORE UPDATE ON public.marketing_landing_pages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


CREATE TABLE public.marketing_landing_page_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  landing_page_id UUID NOT NULL REFERENCES public.marketing_landing_pages(id) ON DELETE CASCADE,
  submitted_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  referrer TEXT,
  ip_address TEXT,
  user_agent TEXT,
  lead_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mlps_tenant ON public.marketing_landing_page_submissions(tenant_id);
CREATE INDEX idx_mlps_lp ON public.marketing_landing_page_submissions(landing_page_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_landing_page_submissions TO authenticated;
GRANT INSERT ON public.marketing_landing_page_submissions TO anon;
GRANT ALL ON public.marketing_landing_page_submissions TO service_role;

ALTER TABLE public.marketing_landing_page_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view submissions"
  ON public.marketing_landing_page_submissions FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Anyone can submit to a published landing page"
  ON public.marketing_landing_page_submissions FOR INSERT TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.marketing_landing_pages lp
      WHERE lp.id = landing_page_id
        AND lp.status = 'published'
        AND lp.tenant_id = marketing_landing_page_submissions.tenant_id
    )
  );

CREATE POLICY "Authenticated can submit"
  ON public.marketing_landing_page_submissions FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
