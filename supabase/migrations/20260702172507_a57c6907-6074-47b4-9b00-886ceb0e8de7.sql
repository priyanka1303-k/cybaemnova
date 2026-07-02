CREATE TABLE public.email_campaign_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  version_number integer NOT NULL DEFAULT 1,
  name text NOT NULL,
  subject text,
  preheader text,
  from_name text,
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  html text,
  note text,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_ecv_tenant ON public.email_campaign_versions(tenant_id);
CREATE INDEX idx_ecv_campaign ON public.email_campaign_versions(campaign_id);
CREATE INDEX idx_ecv_created_at ON public.email_campaign_versions(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_campaign_versions TO authenticated;
GRANT ALL ON public.email_campaign_versions TO service_role;

ALTER TABLE public.email_campaign_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view versions"
  ON public.email_campaign_versions FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant members can create versions"
  ON public.email_campaign_versions FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Creators can delete their own versions"
  ON public.email_campaign_versions FOR DELETE TO authenticated
  USING (created_by = auth.uid() AND tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));