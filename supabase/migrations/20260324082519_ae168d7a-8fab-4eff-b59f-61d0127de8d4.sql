
-- AMC Renewal tracking table
CREATE TABLE public.amc_renewals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) NOT NULL,
  original_contract_id UUID REFERENCES public.amc_contracts(id) NOT NULL,
  new_contract_id UUID REFERENCES public.amc_contracts(id),
  client_id UUID,
  status TEXT NOT NULL DEFAULT 'pending',
  renewal_type TEXT NOT NULL DEFAULT 'standard',
  proposed_value NUMERIC DEFAULT 0,
  proposed_start_date DATE,
  proposed_end_date DATE,
  assigned_to UUID,
  notes TEXT,
  renewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(original_contract_id, status)
);

ALTER TABLE public.amc_renewals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "amc_renewals_select" ON public.amc_renewals FOR SELECT TO authenticated USING (true);
CREATE POLICY "amc_renewals_insert" ON public.amc_renewals FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "amc_renewals_update" ON public.amc_renewals FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
