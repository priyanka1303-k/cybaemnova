
-- Marketing Leads table with scoring, UTM, and lifecycle
CREATE TABLE public.marketing_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  lead_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company_name TEXT,
  designation TEXT,
  campaign_id UUID REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  lead_source TEXT NOT NULL DEFAULT 'website',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  lead_score INTEGER NOT NULL DEFAULT 0,
  score_breakdown JSONB DEFAULT '{}',
  assigned_to UUID,
  notes TEXT,
  converted_to_lead_id UUID,
  converted_at TIMESTAMPTZ,
  converted_by UUID,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketing_leads_select" ON public.marketing_leads
  FOR SELECT TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_leads_insert" ON public.marketing_leads
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_leads_update" ON public.marketing_leads
  FOR UPDATE TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_leads_delete" ON public.marketing_leads
  FOR DELETE TO authenticated USING (tenant_id = get_current_tenant_id());

-- Lead scoring events log
CREATE TABLE public.marketing_lead_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  marketing_lead_id UUID NOT NULL REFERENCES public.marketing_leads(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  score_impact INTEGER NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.marketing_lead_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketing_lead_events_select" ON public.marketing_lead_events
  FOR SELECT TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "marketing_lead_events_insert" ON public.marketing_lead_events
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_current_tenant_id());

-- Auto-update lead score when events are logged
CREATE OR REPLACE FUNCTION public.update_marketing_lead_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_score INTEGER;
  v_new_status TEXT;
  v_current_status TEXT;
BEGIN
  -- Calculate total score
  SELECT COALESCE(SUM(score_impact), 0) INTO v_total_score
  FROM marketing_lead_events
  WHERE marketing_lead_id = NEW.marketing_lead_id;

  -- Get current status
  SELECT status INTO v_current_status
  FROM marketing_leads WHERE id = NEW.marketing_lead_id;

  -- Determine new status based on score
  IF v_current_status NOT IN ('converted', 'sql') THEN
    IF v_total_score >= 70 THEN
      v_new_status := 'sql';
    ELSIF v_total_score >= 40 THEN
      v_new_status := 'mql';
    ELSIF v_total_score >= 10 THEN
      v_new_status := 'engaged';
    ELSE
      v_new_status := v_current_status;
    END IF;
  ELSE
    v_new_status := v_current_status;
  END IF;

  -- Update lead
  UPDATE marketing_leads
  SET lead_score = v_total_score,
      status = v_new_status,
      updated_at = now()
  WHERE id = NEW.marketing_lead_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_marketing_lead_score
  AFTER INSERT ON public.marketing_lead_events
  FOR EACH ROW
  EXECUTE FUNCTION update_marketing_lead_score();

-- Index for performance
CREATE INDEX idx_marketing_leads_tenant_status ON public.marketing_leads(tenant_id, status);
CREATE INDEX idx_marketing_leads_campaign ON public.marketing_leads(campaign_id);
CREATE INDEX idx_marketing_lead_events_lead ON public.marketing_lead_events(marketing_lead_id);
