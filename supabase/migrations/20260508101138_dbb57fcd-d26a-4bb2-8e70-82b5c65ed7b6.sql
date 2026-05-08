
-- =========================================================
-- SUBSCRIPTION PLANS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly', -- weekly, monthly, quarterly, half_yearly, yearly, custom
  interval_days INTEGER,
  trial_days INTEGER NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  hsn_sac_code TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_plans" ON public.subscription_plans FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_plans" ON public.subscription_plans FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_plans" ON public.subscription_plans FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_plans" ON public.subscription_plans FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- SUBSCRIPTIONS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  subscription_number TEXT NOT NULL,
  plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_gstin TEXT,
  billing_address TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  status TEXT NOT NULL DEFAULT 'active', -- trial, active, paused, cancelled, expired
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  trial_ends_on DATE,
  next_billing_date DATE NOT NULL,
  end_date DATE,
  last_invoice_date DATE,
  cancellation_reason TEXT,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_subs" ON public.subscriptions FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_subs" ON public.subscriptions FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_subs" ON public.subscriptions FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_subs" ON public.subscriptions FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- RECURRING INVOICE SCHEDULES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.recurring_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_gstin TEXT,
  billing_address TEXT,
  template_data JSONB NOT NULL DEFAULT '{}'::jsonb, -- { items: [...], notes, terms, currency }
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_run_date DATE NOT NULL,
  end_date DATE,
  occurrences_limit INTEGER,
  occurrences_done INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active', -- active, paused, completed
  last_invoice_id UUID,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.recurring_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_recur" ON public.recurring_schedules FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_recur" ON public.recurring_schedules FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_recur" ON public.recurring_schedules FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_recur" ON public.recurring_schedules FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- PROFORMA INVOICES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.proforma_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  proforma_number TEXT NOT NULL,
  quotation_id UUID,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_gstin TEXT,
  billing_address TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  advance_required NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, accepted, converted, expired
  notes TEXT,
  converted_invoice_id UUID,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.proforma_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_proforma" ON public.proforma_invoices FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_proforma" ON public.proforma_invoices FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_proforma" ON public.proforma_invoices FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_proforma" ON public.proforma_invoices FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- CREDIT NOTES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.credit_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  credit_note_number TEXT NOT NULL,
  invoice_id UUID,
  customer_name TEXT NOT NULL,
  reason TEXT,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'issued', -- draft, issued, applied, cancelled
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_cn" ON public.credit_notes FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_cn" ON public.credit_notes FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_cn" ON public.credit_notes FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_cn" ON public.credit_notes FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- EXPENSE CATEGORIES & EXPENSES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_exp_cat" ON public.expense_categories FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_exp_cat" ON public.expense_categories FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_exp_cat" ON public.expense_categories FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_exp_cat" ON public.expense_categories FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  expense_number TEXT NOT NULL,
  category_id UUID REFERENCES public.expense_categories(id) ON DELETE SET NULL,
  vendor_name TEXT,
  description TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT,
  reference_number TEXT,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, paid
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_exp" ON public.expenses FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_exp" ON public.expenses FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_exp" ON public.expenses FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_exp" ON public.expenses FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- TAX RATES MASTER
-- =========================================================
CREATE TABLE IF NOT EXISTS public.tax_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  tax_type TEXT NOT NULL DEFAULT 'gst', -- gst, vat, sales_tax, custom
  region TEXT, -- IN, AE, US, etc.
  rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  cgst_rate NUMERIC(5,2),
  sgst_rate NUMERIC(5,2),
  igst_rate NUMERIC(5,2),
  hsn_sac_code TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tax_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_tax" ON public.tax_rates FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_tax" ON public.tax_rates FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_tax" ON public.tax_rates FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_tax" ON public.tax_rates FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- =========================================================
-- CUSTOMER PORTAL ACCESS TOKENS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.customer_portal_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.customer_portal_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_portal" ON public.customer_portal_tokens FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_insert_portal" ON public.customer_portal_tokens FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_update_portal" ON public.customer_portal_tokens FOR UPDATE USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_delete_portal" ON public.customer_portal_tokens FOR DELETE USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_subs_tenant_status ON public.subscriptions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_subs_next_billing ON public.subscriptions(next_billing_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_recur_next_run ON public.recurring_schedules(next_run_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_proforma_tenant ON public.proforma_invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_tenant ON public.credit_notes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_expenses_tenant_date ON public.expenses(tenant_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_portal_token ON public.customer_portal_tokens(token);

-- updated_at triggers
CREATE TRIGGER trg_subs_plans_upd BEFORE UPDATE ON public.subscription_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_subs_upd BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_recur_upd BEFORE UPDATE ON public.recurring_schedules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_proforma_upd BEFORE UPDATE ON public.proforma_invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_cn_upd BEFORE UPDATE ON public.credit_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_exp_upd BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
