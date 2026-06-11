
-- Nova Smart Proposal Builder 2.0 — Phase 1 schema

-- ===== Status enum =====
DO $$ BEGIN
  CREATE TYPE public.proposal_v2_status AS ENUM (
    'draft','internal_review','management_approval','customer_shared',
    'customer_accepted','customer_rejected','won','lost'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.proposal_v2_template AS ENUM (
    'software_development','crm','erp','itsm','cloud_services','cyber_security',
    'managed_services','consulting','training','amc','recruitment','generic'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ===== Main =====
CREATE TABLE IF NOT EXISTS public.proposals_v2 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  proposal_number bigserial NOT NULL,
  title text NOT NULL,
  template public.proposal_v2_template NOT NULL DEFAULT 'generic',
  status public.proposal_v2_status NOT NULL DEFAULT 'draft',
  version_number int NOT NULL DEFAULT 1,

  -- Source entity (one of)
  source_type text CHECK (source_type IN ('lead','deal','prospect','client','cpq','manual')),
  source_id uuid,

  -- Auto-pulled client snapshot
  client_id uuid,
  client_company text,
  client_contact_name text,
  client_email text,
  client_mobile text,
  client_address text,
  client_website text,
  client_gst text,
  client_industry text,
  client_category text,
  account_manager_id uuid,

  -- Pricing summary
  currency text NOT NULL DEFAULT 'INR',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount numeric(14,2) NOT NULL DEFAULT 0,
  tax numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  recurring_amount numeric(14,2) NOT NULL DEFAULT 0,

  -- Proposal config
  valid_until date,
  prepared_by uuid,
  prepared_for text,

  -- Misc
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_proposals_v2_tenant ON public.proposals_v2(tenant_id);
CREATE INDEX IF NOT EXISTS idx_proposals_v2_status ON public.proposals_v2(status);
CREATE INDEX IF NOT EXISTS idx_proposals_v2_source ON public.proposals_v2(source_type, source_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposals_v2 TO authenticated;
GRANT ALL ON public.proposals_v2 TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.proposals_v2_proposal_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.proposals_v2_proposal_number_seq TO service_role;
ALTER TABLE public.proposals_v2 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proposals_v2 tenant select" ON public.proposals_v2 FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "proposals_v2 tenant insert" ON public.proposals_v2 FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "proposals_v2 tenant update" ON public.proposals_v2 FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "proposals_v2 tenant delete" ON public.proposals_v2 FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== Sections (dynamic content blocks) =====
CREATE TABLE IF NOT EXISTS public.proposal_v2_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  section_key text NOT NULL,  -- 'cover','exec_summary','client_details','project_overview','features','scope','tech_stack','phases','pricing','terms','risk','team','signature','custom'
  title text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,  -- {body, bullets, table, ai_generated, edited}
  display_order int NOT NULL DEFAULT 0,
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pv2_sections_proposal ON public.proposal_v2_sections(proposal_id, display_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_v2_sections TO authenticated;
GRANT ALL ON public.proposal_v2_sections TO service_role;
ALTER TABLE public.proposal_v2_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pv2_sections tenant all" ON public.proposal_v2_sections FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== Line items (products / services) =====
CREATE TABLE IF NOT EXISTS public.proposal_v2_line_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  category text NOT NULL DEFAULT 'service', -- product|service|license|implementation|support|recurring|tax|discount
  module text,                              -- crm|itsm|hrms|erp|projects|marketing|assets|recruitment
  name text NOT NULL,
  description text,
  unit text DEFAULT 'unit',
  quantity numeric(14,2) NOT NULL DEFAULT 1,
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  discount_percent numeric(5,2) NOT NULL DEFAULT 0,
  tax_percent numeric(5,2) NOT NULL DEFAULT 0,
  line_total numeric(14,2) NOT NULL DEFAULT 0,
  recurring boolean NOT NULL DEFAULT false,
  recurring_period text, -- monthly|annual
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pv2_items_proposal ON public.proposal_v2_line_items(proposal_id, display_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_v2_line_items TO authenticated;
GRANT ALL ON public.proposal_v2_line_items TO service_role;
ALTER TABLE public.proposal_v2_line_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pv2_items tenant all" ON public.proposal_v2_line_items FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== Phases =====
CREATE TABLE IF NOT EXISTS public.proposal_v2_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  phase_name text NOT NULL,
  description text,
  duration_days int,
  start_offset_days int,
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  dependencies jsonb NOT NULL DEFAULT '[]'::jsonb,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  display_order int NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_pv2_phases_proposal ON public.proposal_v2_phases(proposal_id, display_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_v2_phases TO authenticated;
GRANT ALL ON public.proposal_v2_phases TO service_role;
ALTER TABLE public.proposal_v2_phases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pv2_phases tenant all" ON public.proposal_v2_phases FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== Pricing options (A/B/C/Enterprise/Custom) =====
CREATE TABLE IF NOT EXISTS public.proposal_v2_pricing_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  label text NOT NULL,        -- 'Option A', 'Enterprise', etc
  description text,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  recurring_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'INR',
  is_recommended boolean NOT NULL DEFAULT false,
  display_order int NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_pv2_options_proposal ON public.proposal_v2_pricing_options(proposal_id, display_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_v2_pricing_options TO authenticated;
GRANT ALL ON public.proposal_v2_pricing_options TO service_role;
ALTER TABLE public.proposal_v2_pricing_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pv2_options tenant all" ON public.proposal_v2_pricing_options FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== Versions (snapshot history) =====
CREATE TABLE IF NOT EXISTS public.proposal_v2_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  version_number int NOT NULL,
  snapshot jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pv2_versions_proposal ON public.proposal_v2_versions(proposal_id, version_number);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposal_v2_versions TO authenticated;
GRANT ALL ON public.proposal_v2_versions TO service_role;
ALTER TABLE public.proposal_v2_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pv2_versions tenant all" ON public.proposal_v2_versions FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== updated_at trigger =====
CREATE OR REPLACE FUNCTION public.touch_proposals_v2_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_proposals_v2_touch ON public.proposals_v2;
CREATE TRIGGER trg_proposals_v2_touch BEFORE UPDATE ON public.proposals_v2
  FOR EACH ROW EXECUTE FUNCTION public.touch_proposals_v2_updated_at();

DROP TRIGGER IF EXISTS trg_pv2_sections_touch ON public.proposal_v2_sections;
CREATE TRIGGER trg_pv2_sections_touch BEFORE UPDATE ON public.proposal_v2_sections
  FOR EACH ROW EXECUTE FUNCTION public.touch_proposals_v2_updated_at();
