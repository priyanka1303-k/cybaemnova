
-- =====================================================
-- DOCUMENT & TEMPLATE MANAGEMENT SYSTEM (Finance)
-- =====================================================

-- Enums
DO $$ BEGIN
  CREATE TYPE public.finance_doc_type AS ENUM (
    'quotation','proforma_invoice','sales_order','tax_invoice','gst_invoice',
    'subscription_invoice','amc_invoice','credit_note','debit_note',
    'payment_receipt','delivery_challan','purchase_order','vendor_bill',
    'customer_statement','revenue_report','expense_report','tax_summary_report'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.doc_template_status AS ENUM ('draft','published','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.doc_instance_status AS ENUM (
    'draft','review','approved','sent','viewed','signed','paid','completed','cancelled','expired'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============== Brands ==============
CREATE TABLE IF NOT EXISTS public.document_brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  legal_name TEXT,
  logo_url TEXT,
  signature_url TEXT,
  color_primary TEXT DEFAULT '#4F46E5',
  color_accent TEXT DEFAULT '#7C3AED',
  font_family TEXT DEFAULT 'Plus Jakarta Sans',
  address JSONB DEFAULT '{}'::jsonb,
  gst_number TEXT,
  pan_number TEXT,
  region TEXT DEFAULT 'IN',
  currency TEXT DEFAULT 'INR',
  footer_text TEXT,
  bank_details JSONB DEFAULT '{}'::jsonb,
  upi_id TEXT,
  is_default BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_brands_tenant ON public.document_brands(tenant_id);

-- ============== Templates ==============
CREATE TABLE IF NOT EXISTS public.document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  doc_type public.finance_doc_type NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  theme TEXT NOT NULL DEFAULT 'modern_saas',
  layout_json JSONB NOT NULL DEFAULT '{"blocks":[]}'::jsonb,
  css_overrides TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  brand_id UUID REFERENCES public.document_brands(id) ON DELETE SET NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status public.doc_template_status NOT NULL DEFAULT 'draft',
  is_default BOOLEAN NOT NULL DEFAULT false,
  preview_url TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_templates_tenant_type ON public.document_templates(tenant_id, doc_type);
CREATE INDEX IF NOT EXISTS idx_doc_templates_default ON public.document_templates(tenant_id, doc_type, is_default) WHERE is_default = true;

-- ============== Template Versions ==============
CREATE TABLE IF NOT EXISTS public.document_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.document_templates(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  version INTEGER NOT NULL,
  layout_json JSONB NOT NULL,
  css_overrides TEXT,
  changelog TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_tpl_versions_tpl ON public.document_template_versions(template_id, version DESC);

-- ============== Instances ==============
CREATE TABLE IF NOT EXISTS public.document_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  doc_type public.finance_doc_type NOT NULL,
  doc_number TEXT,
  source_table TEXT,
  source_id UUID,
  template_id UUID REFERENCES public.document_templates(id) ON DELETE SET NULL,
  brand_id UUID REFERENCES public.document_brands(id) ON DELETE SET NULL,
  status public.doc_instance_status NOT NULL DEFAULT 'draft',
  rendered_html TEXT,
  pdf_url TEXT,
  data_snapshot JSONB DEFAULT '{}'::jsonb,
  share_token TEXT UNIQUE,
  expires_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_instances_tenant_type ON public.document_instances(tenant_id, doc_type);
CREATE INDEX IF NOT EXISTS idx_doc_instances_source ON public.document_instances(source_table, source_id);
CREATE INDEX IF NOT EXISTS idx_doc_instances_status ON public.document_instances(tenant_id, status);

-- ============== Events (Audit) ==============
CREATE TABLE IF NOT EXISTS public.document_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.document_instances(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  actor_id UUID,
  actor_email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_events_instance ON public.document_events(instance_id, created_at DESC);

-- ============== Signatures ==============
CREATE TABLE IF NOT EXISTS public.document_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.document_instances(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  signer_role TEXT NOT NULL,
  signer_name TEXT,
  signer_email TEXT,
  signature_data TEXT NOT NULL,
  signature_type TEXT DEFAULT 'drawn',
  ip_address TEXT,
  otp_verified BOOLEAN DEFAULT false,
  signed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_sig_instance ON public.document_signatures(instance_id);

-- ============== Share Links ==============
CREATE TABLE IF NOT EXISTS public.document_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES public.document_instances(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  token TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  expires_at TIMESTAMPTZ,
  max_views INTEGER,
  view_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doc_share_token ON public.document_share_links(token) WHERE is_active = true;

-- ============== updated_at triggers ==============
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_doc_brands_updated ON public.document_brands;
CREATE TRIGGER trg_doc_brands_updated BEFORE UPDATE ON public.document_brands
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_doc_templates_updated ON public.document_templates;
CREATE TRIGGER trg_doc_templates_updated BEFORE UPDATE ON public.document_templates
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_doc_instances_updated ON public.document_instances;
CREATE TRIGGER trg_doc_instances_updated BEFORE UPDATE ON public.document_instances
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============== Auto-version on template update ==============
CREATE OR REPLACE FUNCTION public.snapshot_doc_template_version()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (OLD.layout_json IS DISTINCT FROM NEW.layout_json)
     OR (OLD.css_overrides IS DISTINCT FROM NEW.css_overrides) THEN
    INSERT INTO public.document_template_versions
      (template_id, tenant_id, version, layout_json, css_overrides, created_by)
    VALUES
      (OLD.id, OLD.tenant_id, OLD.version, OLD.layout_json, OLD.css_overrides, OLD.created_by);
    NEW.version = OLD.version + 1;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_doc_template_version ON public.document_templates;
CREATE TRIGGER trg_doc_template_version BEFORE UPDATE ON public.document_templates
FOR EACH ROW EXECUTE FUNCTION public.snapshot_doc_template_version();

-- ============== RLS ==============
ALTER TABLE public.document_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_share_links ENABLE ROW LEVEL SECURITY;

-- Brands
CREATE POLICY "tenant members read brands" ON public.document_brands
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members write brands" ON public.document_brands
FOR ALL USING (tenant_id = public.get_current_tenant_id())
WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Templates
CREATE POLICY "tenant members read templates" ON public.document_templates
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members write templates" ON public.document_templates
FOR ALL USING (tenant_id = public.get_current_tenant_id())
WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Template Versions (read-only for tenant, insert via trigger)
CREATE POLICY "tenant members read template versions" ON public.document_template_versions
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members insert template versions" ON public.document_template_versions
FOR INSERT WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Instances
CREATE POLICY "tenant members read instances" ON public.document_instances
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members write instances" ON public.document_instances
FOR ALL USING (tenant_id = public.get_current_tenant_id())
WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Events: append-only
CREATE POLICY "tenant members read events" ON public.document_events
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members insert events" ON public.document_events
FOR INSERT WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Signatures: append-only
CREATE POLICY "tenant members read signatures" ON public.document_signatures
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members insert signatures" ON public.document_signatures
FOR INSERT WITH CHECK (tenant_id = public.get_current_tenant_id());

-- Share links
CREATE POLICY "tenant members read share links" ON public.document_share_links
FOR SELECT USING (tenant_id = public.get_current_tenant_id());
CREATE POLICY "tenant members write share links" ON public.document_share_links
FOR ALL USING (tenant_id = public.get_current_tenant_id())
WITH CHECK (tenant_id = public.get_current_tenant_id());
