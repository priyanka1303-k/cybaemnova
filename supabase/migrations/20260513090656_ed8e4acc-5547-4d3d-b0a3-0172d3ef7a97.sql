
DO $$ BEGIN
  CREATE TYPE public.pricing_category AS ENUM (
    'manpower','hardware','software','cloud','support','amc','licensing','travel','other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.cost_sheet_status AS ENUM (
    'draft','pending_approval','approved','rejected','converted'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.cost_sheet_source AS ENUM (
    'lead','prospect','deal','manual'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pricing_recommendation_source AS ENUM (
    'historical','ai','market'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.pricing_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  category public.pricing_category NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'unit',
  default_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  default_markup_percent NUMERIC(6,2) NOT NULL DEFAULT 20,
  currency TEXT NOT NULL DEFAULT 'INR',
  vendor TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pricing_library_tenant ON public.pricing_library(tenant_id);
CREATE INDEX idx_pricing_library_category ON public.pricing_library(tenant_id, category);
ALTER TABLE public.pricing_library ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cost_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  sheet_number TEXT,
  title TEXT NOT NULL,
  source_type public.cost_sheet_source NOT NULL DEFAULT 'manual',
  source_id UUID,
  client_id UUID,
  service_category_id UUID,
  industry TEXT,
  region TEXT,
  customer_size TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  total_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_markup NUMERIC(14,2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  recommended_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  final_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  margin_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  status public.cost_sheet_status NOT NULL DEFAULT 'draft',
  approval_required BOOLEAN NOT NULL DEFAULT false,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  quotation_id UUID,
  proposal_id UUID,
  notes TEXT,
  created_by UUID,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cost_sheets_tenant ON public.cost_sheets(tenant_id);
CREATE INDEX idx_cost_sheets_status ON public.cost_sheets(tenant_id, status);
CREATE INDEX idx_cost_sheets_source ON public.cost_sheets(source_type, source_id);
ALTER TABLE public.cost_sheets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cost_sheet_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cost_sheet_id UUID NOT NULL REFERENCES public.cost_sheets(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  library_item_id UUID REFERENCES public.pricing_library(id) ON DELETE SET NULL,
  category public.pricing_category NOT NULL,
  description TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'unit',
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
  unit_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  markup_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  line_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cost_sheet_items_sheet ON public.cost_sheet_items(cost_sheet_id);
CREATE INDEX idx_cost_sheet_items_tenant ON public.cost_sheet_items(tenant_id);
ALTER TABLE public.cost_sheet_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.margin_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  service_category_id UUID,
  industry TEXT,
  min_margin_percent NUMERIC(6,2) NOT NULL DEFAULT 10,
  recommended_margin_percent NUMERIC(6,2) NOT NULL DEFAULT 25,
  requires_approval_below NUMERIC(6,2) NOT NULL DEFAULT 15,
  approval_role TEXT NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_margin_rules_tenant ON public.margin_rules(tenant_id);
ALTER TABLE public.margin_rules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.pricing_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  cost_sheet_id UUID REFERENCES public.cost_sheets(id) ON DELETE CASCADE,
  source public.pricing_recommendation_source NOT NULL,
  recommended_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  price_min NUMERIC(14,2),
  price_max NUMERIC(14,2),
  confidence_percent NUMERIC(5,2),
  reasoning TEXT,
  similar_deals_count INTEGER DEFAULT 0,
  avg_won_price NUMERIC(14,2),
  win_rate NUMERIC(5,2),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pricing_recommendations_sheet ON public.pricing_recommendations(cost_sheet_id);
CREATE INDEX idx_pricing_recommendations_tenant ON public.pricing_recommendations(tenant_id);
ALTER TABLE public.pricing_recommendations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.proposal_cost_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  cost_sheet_id UUID NOT NULL REFERENCES public.cost_sheets(id) ON DELETE CASCADE,
  proposal_id UUID NOT NULL,
  section_id UUID,
  mapping_type TEXT NOT NULL DEFAULT 'pricing_table',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_proposal_cost_mapping_proposal ON public.proposal_cost_mapping(proposal_id);
CREATE INDEX idx_proposal_cost_mapping_sheet ON public.proposal_cost_mapping(cost_sheet_id);
ALTER TABLE public.proposal_cost_mapping ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_pricing_library_updated BEFORE UPDATE ON public.pricing_library
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_cost_sheets_updated BEFORE UPDATE ON public.cost_sheets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_cost_sheet_items_updated BEFORE UPDATE ON public.cost_sheet_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_margin_rules_updated BEFORE UPDATE ON public.margin_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.is_pricing_manager(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin'::app_role,'founder'::app_role,'tenant_admin'::app_role,'super_admin'::app_role,'sales_manager'::app_role)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_pricing(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin'::app_role,'founder'::app_role,'tenant_admin'::app_role,'super_admin'::app_role,'sales_manager'::app_role,'sales_executive'::app_role,'finance_manager'::app_role,'finance'::app_role)
  );
$$;

-- pricing_library
CREATE POLICY "tenant view pricing_library" ON public.pricing_library
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "editor insert pricing_library" ON public.pricing_library
  FOR INSERT WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );
CREATE POLICY "editor update pricing_library" ON public.pricing_library
  FOR UPDATE USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );
CREATE POLICY "manager delete pricing_library" ON public.pricing_library
  FOR DELETE USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_pricing_manager(auth.uid())
  );

-- cost_sheets
CREATE POLICY "tenant view cost_sheets" ON public.cost_sheets
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "editor insert cost_sheets" ON public.cost_sheets
  FOR INSERT WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );
CREATE POLICY "editor update cost_sheets" ON public.cost_sheets
  FOR UPDATE USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.can_edit_pricing(auth.uid()) OR public.is_pricing_manager(auth.uid()))
  );
CREATE POLICY "manager delete cost_sheets" ON public.cost_sheets
  FOR DELETE USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_pricing_manager(auth.uid())
  );

-- cost_sheet_items
CREATE POLICY "tenant view cost_sheet_items" ON public.cost_sheet_items
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "editor manage cost_sheet_items" ON public.cost_sheet_items
  FOR ALL USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  ) WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );

-- margin_rules
CREATE POLICY "tenant view margin_rules" ON public.margin_rules
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "manager manage margin_rules" ON public.margin_rules
  FOR ALL USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_pricing_manager(auth.uid())
  ) WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_pricing_manager(auth.uid())
  );

-- pricing_recommendations
CREATE POLICY "tenant view pricing_recommendations" ON public.pricing_recommendations
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "editor manage pricing_recommendations" ON public.pricing_recommendations
  FOR ALL USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  ) WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );

-- proposal_cost_mapping
CREATE POLICY "tenant view proposal_cost_mapping" ON public.proposal_cost_mapping
  FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "editor manage proposal_cost_mapping" ON public.proposal_cost_mapping
  FOR ALL USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  ) WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.can_edit_pricing(auth.uid())
  );
