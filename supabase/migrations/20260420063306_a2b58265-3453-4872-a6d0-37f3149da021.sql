
-- ============================================================
-- AGREEMENT FINANCIAL STRUCTURING & ESCALATION
-- ============================================================

-- Enums
DO $$ BEGIN
  CREATE TYPE public.agreement_payment_type AS ENUM (
    'one_time','monthly','quarterly','half_yearly','yearly','custom'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.agreement_invoice_generation AS ENUM (
    'advance','on_start_date','monthly','quarterly','yearly','milestone','custom'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.agreement_installment_status AS ENUM (
    'pending','invoiced','paid','overdue','waived','cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.escalation_contact_type AS ENUM ('internal','external');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- agreement_payments (1:1 with agreement)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.agreement_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  agreement_id UUID NOT NULL UNIQUE REFERENCES public.agreements(id) ON DELETE CASCADE,
  payment_type public.agreement_payment_type NOT NULL DEFAULT 'one_time',
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  start_date DATE,
  end_date DATE,
  invoice_generation public.agreement_invoice_generation NOT NULL DEFAULT 'on_start_date',
  invoice_day INT CHECK (invoice_day BETWEEN 1 AND 31),
  grace_period_days INT NOT NULL DEFAULT 0,
  late_fee_percent NUMERIC(5,2),
  notes TEXT,
  auto_generate_invoices BOOLEAN NOT NULL DEFAULT false,
  notify_before_days INT NOT NULL DEFAULT 3,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agreement_payments_tenant ON public.agreement_payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agreement_payments_agreement ON public.agreement_payments(agreement_id);

-- ============================================================
-- agreement_payment_schedule (installments)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.agreement_payment_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  installment_no INT NOT NULL,
  period_label TEXT,
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  status public.agreement_installment_status NOT NULL DEFAULT 'pending',
  invoice_id UUID,
  invoice_number TEXT,
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  paid_at TIMESTAMPTZ,
  notes TEXT,
  notified_at TIMESTAMPTZ,
  overdue_alerted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agreement_id, installment_no)
);

CREATE INDEX IF NOT EXISTS idx_aps_tenant ON public.agreement_payment_schedule(tenant_id);
CREATE INDEX IF NOT EXISTS idx_aps_agreement ON public.agreement_payment_schedule(agreement_id);
CREATE INDEX IF NOT EXISTS idx_aps_due_date ON public.agreement_payment_schedule(due_date);
CREATE INDEX IF NOT EXISTS idx_aps_status ON public.agreement_payment_schedule(status);

-- ============================================================
-- agreement_escalation_matrix
-- ============================================================
CREATE TABLE IF NOT EXISTS public.agreement_escalation_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  level INT NOT NULL CHECK (level BETWEEN 1 AND 5),
  contact_type public.escalation_contact_type NOT NULL DEFAULT 'internal',
  user_id UUID,         -- profiles.id when contact_type = 'internal'
  contact_name TEXT NOT NULL,
  role_title TEXT,
  email TEXT,
  phone TEXT,
  -- Triggers
  trigger_sla_breach BOOLEAN NOT NULL DEFAULT true,
  trigger_payment_delay BOOLEAN NOT NULL DEFAULT true,
  trigger_issue_unresolved BOOLEAN NOT NULL DEFAULT true,
  escalate_after_hours INT NOT NULL DEFAULT 24,
  notify_email BOOLEAN NOT NULL DEFAULT true,
  notify_whatsapp BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agreement_id, level)
);

CREATE INDEX IF NOT EXISTS idx_aem_tenant ON public.agreement_escalation_matrix(tenant_id);
CREATE INDEX IF NOT EXISTS idx_aem_agreement ON public.agreement_escalation_matrix(agreement_id);
CREATE INDEX IF NOT EXISTS idx_aem_user ON public.agreement_escalation_matrix(user_id);

-- ============================================================
-- updated_at triggers (reuse existing function if available)
-- ============================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at_timestamp') THEN
    CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
    RETURNS TRIGGER LANGUAGE plpgsql AS $f$
    BEGIN NEW.updated_at = now(); RETURN NEW; END;
    $f$;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_ap_updated_at ON public.agreement_payments;
CREATE TRIGGER trg_ap_updated_at BEFORE UPDATE ON public.agreement_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_aps_updated_at ON public.agreement_payment_schedule;
CREATE TRIGGER trg_aps_updated_at BEFORE UPDATE ON public.agreement_payment_schedule
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_aem_updated_at ON public.agreement_escalation_matrix;
CREATE TRIGGER trg_aem_updated_at BEFORE UPDATE ON public.agreement_escalation_matrix
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE public.agreement_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreement_payment_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreement_escalation_matrix ENABLE ROW LEVEL SECURITY;

-- Helper: tenant access via profiles.tenant_id
DROP POLICY IF EXISTS "ap_tenant_select" ON public.agreement_payments;
CREATE POLICY "ap_tenant_select" ON public.agreement_payments FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "ap_tenant_insert" ON public.agreement_payments;
CREATE POLICY "ap_tenant_insert" ON public.agreement_payments FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "ap_tenant_update" ON public.agreement_payments;
CREATE POLICY "ap_tenant_update" ON public.agreement_payments FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "ap_tenant_delete" ON public.agreement_payments;
CREATE POLICY "ap_tenant_delete" ON public.agreement_payments FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aps_tenant_select" ON public.agreement_payment_schedule;
CREATE POLICY "aps_tenant_select" ON public.agreement_payment_schedule FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aps_tenant_insert" ON public.agreement_payment_schedule;
CREATE POLICY "aps_tenant_insert" ON public.agreement_payment_schedule FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aps_tenant_update" ON public.agreement_payment_schedule;
CREATE POLICY "aps_tenant_update" ON public.agreement_payment_schedule FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aps_tenant_delete" ON public.agreement_payment_schedule;
CREATE POLICY "aps_tenant_delete" ON public.agreement_payment_schedule FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aem_tenant_select" ON public.agreement_escalation_matrix;
CREATE POLICY "aem_tenant_select" ON public.agreement_escalation_matrix FOR SELECT
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aem_tenant_insert" ON public.agreement_escalation_matrix;
CREATE POLICY "aem_tenant_insert" ON public.agreement_escalation_matrix FOR INSERT
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aem_tenant_update" ON public.agreement_escalation_matrix;
CREATE POLICY "aem_tenant_update" ON public.agreement_escalation_matrix FOR UPDATE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "aem_tenant_delete" ON public.agreement_escalation_matrix;
CREATE POLICY "aem_tenant_delete" ON public.agreement_escalation_matrix FOR DELETE
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
