
-- Pricing version history (snapshots)
CREATE TABLE IF NOT EXISTS public.pricing_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cost_sheet_id uuid NOT NULL REFERENCES public.cost_sheets(id) ON DELETE CASCADE,
  version_number int NOT NULL,
  total_cost numeric(14,2) NOT NULL DEFAULT 0,
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  recommended_price numeric(14,2) NOT NULL DEFAULT 0,
  final_price numeric(14,2) NOT NULL DEFAULT 0,
  margin_percent numeric(6,2) NOT NULL DEFAULT 0,
  pricing_mode text,
  snapshot jsonb,
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cost_sheet_id, version_number)
);
CREATE INDEX IF NOT EXISTS idx_pricing_versions_sheet ON public.pricing_versions(cost_sheet_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_pricing_versions_tenant ON public.pricing_versions(tenant_id);
ALTER TABLE public.pricing_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant view pricing_versions" ON public.pricing_versions FOR SELECT
  USING (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid()));
CREATE POLICY "editor insert pricing_versions" ON public.pricing_versions FOR INSERT
  WITH CHECK (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
    AND can_edit_pricing(auth.uid()));
CREATE POLICY "manager delete pricing_versions" ON public.pricing_versions FOR DELETE
  USING (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
    AND is_pricing_manager(auth.uid()));

-- Market benchmarks
CREATE TABLE IF NOT EXISTS public.market_benchmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  service_category_id uuid,
  industry text,
  region text,
  customer_size text,
  currency text NOT NULL DEFAULT 'INR',
  market_avg_price numeric(14,2) NOT NULL DEFAULT 0,
  market_min_price numeric(14,2) NOT NULL DEFAULT 0,
  market_max_price numeric(14,2) NOT NULL DEFAULT 0,
  competitive_price numeric(14,2) NOT NULL DEFAULT 0,
  source text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_market_benchmarks_lookup ON public.market_benchmarks(tenant_id, industry, region);
ALTER TABLE public.market_benchmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant view market_benchmarks" ON public.market_benchmarks FOR SELECT
  USING (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid()));
CREATE POLICY "editor insert market_benchmarks" ON public.market_benchmarks FOR INSERT
  WITH CHECK (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
    AND can_edit_pricing(auth.uid()));
CREATE POLICY "editor update market_benchmarks" ON public.market_benchmarks FOR UPDATE
  USING (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
    AND (can_edit_pricing(auth.uid()) OR is_pricing_manager(auth.uid())));
CREATE POLICY "manager delete market_benchmarks" ON public.market_benchmarks FOR DELETE
  USING (tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
    AND is_pricing_manager(auth.uid()));

CREATE TRIGGER trg_market_benchmarks_updated_at
  BEFORE UPDATE ON public.market_benchmarks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
