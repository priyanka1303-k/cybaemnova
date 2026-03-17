
CREATE TABLE public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  campaign_name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'google_ads',
  budget NUMERIC(12,2) DEFAULT 0,
  spent NUMERIC(12,2) DEFAULT 0,
  start_date DATE,
  end_date DATE,
  target_audience TEXT,
  campaign_owner UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'cancelled')),
  description TEXT,
  leads_generated INTEGER DEFAULT 0,
  prospects_created INTEGER DEFAULT 0,
  deals_converted INTEGER DEFAULT 0,
  cost_per_lead NUMERIC(10,2) DEFAULT 0,
  conversion_rate NUMERIC(5,2) DEFAULT 0,
  tags TEXT[],
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketing_campaigns_select" ON public.marketing_campaigns
  FOR SELECT TO authenticated
  USING (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_campaigns_insert" ON public.marketing_campaigns
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_campaigns_update" ON public.marketing_campaigns
  FOR UPDATE TO authenticated
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_campaigns_delete" ON public.marketing_campaigns
  FOR DELETE TO authenticated
  USING (tenant_id = get_current_tenant_id());

CREATE INDEX idx_marketing_campaigns_tenant ON public.marketing_campaigns(tenant_id);
CREATE INDEX idx_marketing_campaigns_status ON public.marketing_campaigns(tenant_id, status);
CREATE INDEX idx_marketing_campaigns_channel ON public.marketing_campaigns(tenant_id, channel);
