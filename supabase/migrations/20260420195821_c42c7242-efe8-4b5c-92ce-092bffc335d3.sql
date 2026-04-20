CREATE TABLE public.lead_discovery_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  created_by UUID NOT NULL,
  search_batch_id UUID,
  source TEXT NOT NULL CHECK (source IN ('ai', 'google_maps', 'firecrawl', 'csv', 'linkedin', 'manual')),
  search_query JSONB,
  company_name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  linkedin_url TEXT,
  industry TEXT,
  country TEXT,
  city TEXT,
  employee_size TEXT,
  business_type TEXT,
  service_need TEXT,
  lead_score INTEGER NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
  tags TEXT[] NOT NULL DEFAULT '{}',
  ai_analysis TEXT,
  duplicate_status TEXT NOT NULL DEFAULT 'unique' CHECK (duplicate_status IN ('unique', 'duplicate', 'similar')),
  duplicate_of_type TEXT,
  duplicate_of_id UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'imported', 'rejected')),
  imported_prospect_id UUID,
  rejection_reason TEXT,
  assigned_to UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ldr_tenant ON public.lead_discovery_results(tenant_id);
CREATE INDEX idx_ldr_status ON public.lead_discovery_results(tenant_id, status);
CREATE INDEX idx_ldr_source ON public.lead_discovery_results(tenant_id, source);
CREATE INDEX idx_ldr_score ON public.lead_discovery_results(tenant_id, lead_score DESC);
CREATE INDEX idx_ldr_batch ON public.lead_discovery_results(search_batch_id);
CREATE INDEX idx_ldr_created ON public.lead_discovery_results(tenant_id, created_at DESC);

ALTER TABLE public.lead_discovery_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view discovery results"
  ON public.lead_discovery_results FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant members can insert discovery results"
  ON public.lead_discovery_results FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND created_by = auth.uid());

CREATE POLICY "Tenant members can update discovery results"
  ON public.lead_discovery_results FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant members can delete discovery results"
  ON public.lead_discovery_results FOR DELETE
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_ldr_updated_at
  BEFORE UPDATE ON public.lead_discovery_results
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();