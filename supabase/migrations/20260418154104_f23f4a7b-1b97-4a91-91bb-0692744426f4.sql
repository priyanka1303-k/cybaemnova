
-- ============== ENUMS ==============
DO $$ BEGIN
  CREATE TYPE public.agreement_type AS ENUM (
    'amc_infrastructure','amc_software','amc_cloud',
    'project_networking','project_software','project_cloud','project_staffing',
    'nda_mutual','nda_oneway',
    'vendor','partnership','investor','msa','custom'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.agreement_status AS ENUM (
    'draft','pending_review','sent','viewed','partially_signed','signed','active','expired','terminated','cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.agreement_party_role AS ENUM (
    'company','client','vendor','partner','investor','witness','guarantor'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.party_type AS ENUM ('client','vendor','partner','investor','custom');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============== PARTNERS ==============
CREATE TABLE IF NOT EXISTS public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  partner_name text NOT NULL,
  partner_code text,
  partner_type text DEFAULT 'channel', -- channel, referral, technology, reseller
  legal_entity_name text,
  contact_person text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  country text DEFAULT 'India',
  pincode text,
  gstin text,
  pan text,
  website text,
  commission_type text DEFAULT 'percentage', -- percentage, flat, tiered
  commission_rate numeric DEFAULT 0,
  payment_terms text,
  status text DEFAULT 'active', -- active, inactive, suspended
  notes text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_partners_tenant ON public.partners(tenant_id) WHERE deleted_at IS NULL;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partners_tenant_select ON public.partners;
CREATE POLICY partners_tenant_select ON public.partners FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS partners_tenant_insert ON public.partners;
CREATE POLICY partners_tenant_insert ON public.partners FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS partners_tenant_update ON public.partners;
CREATE POLICY partners_tenant_update ON public.partners FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS partners_tenant_delete ON public.partners;
CREATE POLICY partners_tenant_delete ON public.partners FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== INVESTORS ==============
CREATE TABLE IF NOT EXISTS public.investors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  investor_name text NOT NULL,
  investor_code text,
  investor_type text DEFAULT 'angel', -- angel, vc, strategic, individual, institutional
  legal_entity_name text,
  contact_person text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  country text DEFAULT 'India',
  pincode text,
  gstin text,
  pan text,
  website text,
  total_committed numeric DEFAULT 0,
  total_invested numeric DEFAULT 0,
  equity_held_percent numeric DEFAULT 0,
  status text DEFAULT 'active', -- active, exited, prospective
  notes text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_investors_tenant ON public.investors(tenant_id) WHERE deleted_at IS NULL;
ALTER TABLE public.investors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS investors_tenant_select ON public.investors;
CREATE POLICY investors_tenant_select ON public.investors FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS investors_tenant_insert ON public.investors;
CREATE POLICY investors_tenant_insert ON public.investors FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS investors_tenant_update ON public.investors;
CREATE POLICY investors_tenant_update ON public.investors FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS investors_tenant_delete ON public.investors;
CREATE POLICY investors_tenant_delete ON public.investors FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== AGREEMENT TEMPLATES ==============
CREATE TABLE IF NOT EXISTS public.agreement_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  template_key text NOT NULL,
  template_name text NOT NULL,
  agreement_type public.agreement_type NOT NULL,
  description text,
  category text, -- AMC, Project, NDA, Vendor, Partnership, Investor
  version text DEFAULT '1.0',
  is_active boolean DEFAULT true,
  is_system_default boolean DEFAULT false, -- seeded defaults
  default_payment_terms jsonb DEFAULT '{}'::jsonb,
  default_sla jsonb DEFAULT '{}'::jsonb,
  default_jurisdiction text DEFAULT 'Hyderabad, Telangana, India',
  default_governing_law text DEFAULT 'Laws of India',
  branding_config jsonb DEFAULT '{}'::jsonb, -- logo, colors, header, footer
  variables jsonb DEFAULT '[]'::jsonb, -- list of placeholder variables
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_agreement_templates_tenant ON public.agreement_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agreement_templates_type ON public.agreement_templates(agreement_type);
ALTER TABLE public.agreement_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS agreement_templates_select ON public.agreement_templates;
CREATE POLICY agreement_templates_select ON public.agreement_templates FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_templates_insert ON public.agreement_templates;
CREATE POLICY agreement_templates_insert ON public.agreement_templates FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_templates_update ON public.agreement_templates;
CREATE POLICY agreement_templates_update ON public.agreement_templates FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_templates_delete ON public.agreement_templates;
CREATE POLICY agreement_templates_delete ON public.agreement_templates FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== TEMPLATE SECTIONS ==============
CREATE TABLE IF NOT EXISTS public.agreement_template_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.agreement_templates(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  section_key text NOT NULL, -- definitions, scope, payment, confidentiality, etc.
  section_title text NOT NULL,
  section_body text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_locked boolean DEFAULT false, -- locked legal core (liability, jurisdiction, IP)
  is_required boolean DEFAULT true,
  is_annexure boolean DEFAULT false,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_template_sections_template ON public.agreement_template_sections(template_id);
ALTER TABLE public.agreement_template_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS template_sections_select ON public.agreement_template_sections;
CREATE POLICY template_sections_select ON public.agreement_template_sections FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS template_sections_insert ON public.agreement_template_sections;
CREATE POLICY template_sections_insert ON public.agreement_template_sections FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS template_sections_update ON public.agreement_template_sections;
CREATE POLICY template_sections_update ON public.agreement_template_sections FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS template_sections_delete ON public.agreement_template_sections;
CREATE POLICY template_sections_delete ON public.agreement_template_sections FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== AGREEMENTS ==============
CREATE TABLE IF NOT EXISTS public.agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  agreement_number text NOT NULL,
  template_id uuid REFERENCES public.agreement_templates(id) ON DELETE SET NULL,
  agreement_type public.agreement_type NOT NULL,
  title text NOT NULL,
  status public.agreement_status DEFAULT 'draft',

  -- linked CRM entities (any one, optional)
  client_id uuid,
  deal_id uuid,
  vendor_id uuid,
  partner_id uuid,
  investor_id uuid,

  -- counterparty snapshot (denormalized so name doesn't change after sending)
  counterparty_type public.party_type,
  counterparty_name text,
  counterparty_legal_name text,
  counterparty_address text,
  counterparty_email text,
  counterparty_phone text,
  counterparty_gstin text,
  counterparty_pan text,

  -- dates & financials
  effective_date date,
  start_date date,
  end_date date,
  signed_date date,
  contract_value numeric DEFAULT 0,
  currency text DEFAULT 'INR',
  payment_terms jsonb DEFAULT '{}'::jsonb, -- {type, advance_pct, milestones, gst_pct, late_fee_pct}
  sla_terms jsonb DEFAULT '{}'::jsonb,

  -- legal
  jurisdiction text DEFAULT 'Hyderabad, Telangana, India',
  governing_law text DEFAULT 'Laws of India',
  auto_renew boolean DEFAULT false,
  renewal_notice_days integer DEFAULT 30,

  -- variables for placeholder substitution
  variables jsonb DEFAULT '{}'::jsonb,

  -- branding override
  branding_config jsonb DEFAULT '{}'::jsonb,

  -- pdf
  pdf_url text,
  pdf_generated_at timestamptz,

  -- meta
  notes text,
  internal_remarks text,
  created_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_agreements_tenant ON public.agreements(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_agreements_status ON public.agreements(status);
CREATE INDEX IF NOT EXISTS idx_agreements_type ON public.agreements(agreement_type);
CREATE INDEX IF NOT EXISTS idx_agreements_client ON public.agreements(client_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_agreements_number ON public.agreements(tenant_id, agreement_number);

ALTER TABLE public.agreements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS agreements_select ON public.agreements;
CREATE POLICY agreements_select ON public.agreements FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreements_insert ON public.agreements;
CREATE POLICY agreements_insert ON public.agreements FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreements_update ON public.agreements;
CREATE POLICY agreements_update ON public.agreements FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreements_delete ON public.agreements;
CREATE POLICY agreements_delete ON public.agreements FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== AGREEMENT SECTIONS (per-agreement editable copy) ==============
CREATE TABLE IF NOT EXISTS public.agreement_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  section_key text NOT NULL,
  section_title text NOT NULL,
  section_body text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_locked boolean DEFAULT false,
  is_annexure boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_agreement_sections_agr ON public.agreement_sections(agreement_id);
ALTER TABLE public.agreement_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS agreement_sections_select ON public.agreement_sections;
CREATE POLICY agreement_sections_select ON public.agreement_sections FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_sections_insert ON public.agreement_sections;
CREATE POLICY agreement_sections_insert ON public.agreement_sections FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_sections_update ON public.agreement_sections;
CREATE POLICY agreement_sections_update ON public.agreement_sections FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS agreement_sections_delete ON public.agreement_sections;
CREATE POLICY agreement_sections_delete ON public.agreement_sections FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== PARTIES ==============
CREATE TABLE IF NOT EXISTS public.agreement_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  role public.agreement_party_role NOT NULL,
  party_name text NOT NULL,
  legal_name text,
  designation text,
  email text,
  phone text,
  address text,
  signing_order integer DEFAULT 1,
  signed boolean DEFAULT false,
  signed_at timestamptz,
  signature_data text, -- base64 image / typed name
  signature_method text, -- typed, drawn, docusign, manual_upload
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parties_agr ON public.agreement_parties(agreement_id);
ALTER TABLE public.agreement_parties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS parties_select ON public.agreement_parties;
CREATE POLICY parties_select ON public.agreement_parties FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS parties_insert ON public.agreement_parties;
CREATE POLICY parties_insert ON public.agreement_parties FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS parties_update ON public.agreement_parties;
CREATE POLICY parties_update ON public.agreement_parties FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS parties_delete ON public.agreement_parties;
CREATE POLICY parties_delete ON public.agreement_parties FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== ACTIVITY LOG ==============
CREATE TABLE IF NOT EXISTS public.agreement_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  activity_type text NOT NULL, -- created, edited, sent, viewed, signed, downloaded, status_changed
  description text,
  actor_id uuid,
  actor_name text,
  metadata jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_agr ON public.agreement_activity(agreement_id);
ALTER TABLE public.agreement_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS activity_select ON public.agreement_activity;
CREATE POLICY activity_select ON public.agreement_activity FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS activity_insert ON public.agreement_activity;
CREATE POLICY activity_insert ON public.agreement_activity FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- ============== SHARE LINKS ==============
CREATE TABLE IF NOT EXISTS public.agreement_share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  share_token text NOT NULL UNIQUE,
  recipient_email text,
  recipient_name text,
  allow_signing boolean DEFAULT false,
  view_count integer DEFAULT 0,
  last_viewed_at timestamptz,
  expires_at timestamptz,
  is_active boolean DEFAULT true,
  created_by uuid,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_share_links_token ON public.agreement_share_links(share_token);
ALTER TABLE public.agreement_share_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS share_links_tenant_select ON public.agreement_share_links;
CREATE POLICY share_links_tenant_select ON public.agreement_share_links FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS share_links_tenant_insert ON public.agreement_share_links;
CREATE POLICY share_links_tenant_insert ON public.agreement_share_links FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS share_links_tenant_update ON public.agreement_share_links;
CREATE POLICY share_links_tenant_update ON public.agreement_share_links FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Public read of share-link metadata + linked agreement is handled via an edge function in Phase 2.

-- ============== updated_at triggers ==============
CREATE OR REPLACE FUNCTION public.set_updated_at_agreements()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_partners_updated BEFORE UPDATE ON public.partners
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_investors_updated BEFORE UPDATE ON public.investors
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_agreement_templates_updated BEFORE UPDATE ON public.agreement_templates
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_agreement_template_sections_updated BEFORE UPDATE ON public.agreement_template_sections
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_agreements_updated BEFORE UPDATE ON public.agreements
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_agreement_sections_updated BEFORE UPDATE ON public.agreement_sections
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_agreements();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============== AGREEMENT NUMBER GENERATOR ==============
CREATE OR REPLACE FUNCTION public.generate_agreement_number(p_tenant uuid, p_type public.agreement_type)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  v_prefix text;
  v_year text := to_char(now(), 'YY');
  v_count integer;
BEGIN
  v_prefix := CASE
    WHEN p_type::text LIKE 'amc_%' THEN 'AMC'
    WHEN p_type::text LIKE 'project_%' THEN 'PRJ'
    WHEN p_type::text LIKE 'nda_%' THEN 'NDA'
    WHEN p_type = 'vendor' THEN 'VND'
    WHEN p_type = 'partnership' THEN 'PTR'
    WHEN p_type = 'investor' THEN 'INV'
    WHEN p_type = 'msa' THEN 'MSA'
    ELSE 'AGR'
  END;
  SELECT COUNT(*)+1 INTO v_count FROM public.agreements
    WHERE tenant_id = p_tenant AND agreement_type = p_type;
  RETURN v_prefix || '-' || v_year || '-' || LPAD(v_count::text, 4, '0');
END $$;
