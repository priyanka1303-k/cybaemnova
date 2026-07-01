
-- Marketing leads: rich attribution
ALTER TABLE public.marketing_leads
  ADD COLUMN IF NOT EXISTS utm_term text,
  ADD COLUMN IF NOT EXISTS utm_content text,
  ADD COLUMN IF NOT EXISTS device text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS gclid text,
  ADD COLUMN IF NOT EXISTS ad_group_external_id text,
  ADD COLUMN IF NOT EXISTS keyword text,
  ADD COLUMN IF NOT EXISTS campaign_external_id text,
  ADD COLUMN IF NOT EXISTS ad_campaign_id uuid REFERENCES public.ad_campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS external_lead_id text;

CREATE UNIQUE INDEX IF NOT EXISTS uq_marketing_leads_external
  ON public.marketing_leads(tenant_id, lead_source, external_lead_id)
  WHERE external_lead_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_marketing_leads_ad_campaign
  ON public.marketing_leads(ad_campaign_id);

-- CRM leads: keep external id for cross-linking / dedup
CREATE UNIQUE INDEX IF NOT EXISTS uq_leads_external
  ON public.leads(tenant_id, external_lead_id)
  WHERE external_lead_id IS NOT NULL;

-- OAuth state table for Google Ads connect flow
CREATE TABLE IF NOT EXISTS public.ad_oauth_states (
  state text PRIMARY KEY,
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  platform text NOT NULL,
  redirect_to text,
  code_verifier text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_oauth_states TO authenticated;
GRANT ALL ON public.ad_oauth_states TO service_role;

ALTER TABLE public.ad_oauth_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own oauth states"
  ON public.ad_oauth_states FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_ad_oauth_states_expires ON public.ad_oauth_states(expires_at);
