-- ============ SALES ORDERS ============
CREATE TABLE public.sales_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  so_number text NOT NULL,
  quotation_id uuid REFERENCES public.quotations(id) ON DELETE SET NULL,
  closure_id uuid,
  client_id uuid,
  business_name text NOT NULL,
  contact_person text,
  contact_email text,
  contact_phone text,
  billing_address text,
  shipping_address text,
  client_gstin text,
  client_state text,
  place_of_supply text,
  currency text DEFAULT 'INR',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  cgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  sgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  igst_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft', -- draft | approved | processing | completed | cancelled
  expected_delivery date,
  notes text,
  terms_conditions text,
  owner_id uuid,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_sales_orders_tenant ON public.sales_orders(tenant_id);
CREATE INDEX idx_sales_orders_quote ON public.sales_orders(quotation_id);
CREATE INDEX idx_sales_orders_status ON public.sales_orders(status);
CREATE UNIQUE INDEX uq_sales_orders_number ON public.sales_orders(tenant_id, so_number);

CREATE TABLE public.sales_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_order_id uuid NOT NULL REFERENCES public.sales_orders(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 1,
  item_name text NOT NULL,
  description text,
  hsn_sac_code text,
  quantity numeric(12,3) NOT NULL DEFAULT 1,
  unit text DEFAULT 'Nos',
  rate numeric(14,2) NOT NULL DEFAULT 0,
  discount_percent numeric(5,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 18,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_so_items_so ON public.sales_order_items(sales_order_id);

-- ============ GST INVOICES ============
CREATE TABLE public.gst_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  invoice_number text NOT NULL,
  invoice_type text NOT NULL DEFAULT 'tax_invoice', -- tax_invoice | proforma | credit_note | export
  sales_order_id uuid REFERENCES public.sales_orders(id) ON DELETE SET NULL,
  quotation_id uuid REFERENCES public.quotations(id) ON DELETE SET NULL,
  closure_id uuid,
  client_id uuid,
  business_name text NOT NULL,
  contact_person text,
  contact_email text,
  contact_phone text,
  billing_address text,
  shipping_address text,
  client_gstin text,
  client_state text,
  place_of_supply text,
  supplier_gstin text,
  supplier_state text,
  is_inter_state boolean NOT NULL DEFAULT false,
  currency text DEFAULT 'INR',
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  cgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  sgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  igst_amount numeric(14,2) NOT NULL DEFAULT 0,
  round_off numeric(8,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  amount_paid numeric(14,2) NOT NULL DEFAULT 0,
  amount_due numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft', -- draft | sent | partial | paid | overdue | cancelled
  notes text,
  terms_conditions text,
  owner_id uuid,
  created_by uuid NOT NULL,
  sent_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_gst_inv_tenant ON public.gst_invoices(tenant_id);
CREATE INDEX idx_gst_inv_so ON public.gst_invoices(sales_order_id);
CREATE INDEX idx_gst_inv_status ON public.gst_invoices(status);
CREATE UNIQUE INDEX uq_gst_invoice_number ON public.gst_invoices(tenant_id, invoice_number);

CREATE TABLE public.gst_invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 1,
  item_name text NOT NULL,
  description text,
  hsn_sac_code text,
  quantity numeric(12,3) NOT NULL DEFAULT 1,
  unit text DEFAULT 'Nos',
  rate numeric(14,2) NOT NULL DEFAULT 0,
  discount_percent numeric(5,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 18,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  cgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  sgst_amount numeric(14,2) NOT NULL DEFAULT 0,
  igst_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_gst_inv_items_inv ON public.gst_invoice_items(invoice_id);

-- ============ PAYMENTS (manual) ============
CREATE TABLE public.gst_invoice_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  invoice_id uuid NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric(14,2) NOT NULL,
  method text NOT NULL DEFAULT 'bank_transfer', -- upi | bank_transfer | cash | cheque | card | other
  reference_number text,
  bank_name text,
  notes text,
  recorded_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_gst_payments_invoice ON public.gst_invoice_payments(invoice_id);
CREATE INDEX idx_gst_payments_tenant ON public.gst_invoice_payments(tenant_id);

-- ============ TRIGGERS ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_sales_orders_updated BEFORE UPDATE ON public.sales_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_gst_invoices_updated BEFORE UPDATE ON public.gst_invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-recompute invoice paid/due/status when payments change
CREATE OR REPLACE FUNCTION public.fn_recalc_gst_invoice_payment()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_invoice_id uuid;
  v_paid numeric(14,2);
  v_total numeric(14,2);
  v_due numeric(14,2);
  v_status text;
BEGIN
  v_invoice_id := COALESCE(NEW.invoice_id, OLD.invoice_id);
  SELECT COALESCE(SUM(amount), 0) INTO v_paid FROM public.gst_invoice_payments WHERE invoice_id = v_invoice_id;
  SELECT total_amount, status INTO v_total, v_status FROM public.gst_invoices WHERE id = v_invoice_id;
  v_due := GREATEST(v_total - v_paid, 0);
  IF v_paid >= v_total AND v_total > 0 THEN
    v_status := 'paid';
  ELSIF v_paid > 0 THEN
    v_status := 'partial';
  ELSIF v_status IN ('paid','partial') THEN
    v_status := 'sent';
  END IF;
  UPDATE public.gst_invoices
    SET amount_paid = v_paid,
        amount_due = v_due,
        status = v_status,
        paid_at = CASE WHEN v_status = 'paid' THEN now() ELSE NULL END
    WHERE id = v_invoice_id;
  RETURN NULL;
END; $$;

CREATE TRIGGER trg_recalc_gst_invoice_payment
AFTER INSERT OR UPDATE OR DELETE ON public.gst_invoice_payments
FOR EACH ROW EXECUTE FUNCTION public.fn_recalc_gst_invoice_payment();

-- Lock paid/cancelled invoices
CREATE OR REPLACE FUNCTION public.fn_lock_paid_gst_invoice()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('paid','cancelled') AND NEW.status = OLD.status THEN
    -- Allow only metadata fields to change? Simplest: block any update
    RAISE EXCEPTION 'Invoice is locked (status: %)', OLD.status;
  END IF;
  RETURN NEW;
END; $$;
-- Note: not attached as trigger by default to allow status transitions; status change goes via app logic.

-- ============ RLS ============
ALTER TABLE public.sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_payments ENABLE ROW LEVEL SECURITY;

-- Helper: tenant of current user
CREATE OR REPLACE FUNCTION public.current_user_tenant_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Helper: finance staff
CREATE OR REPLACE FUNCTION public.is_finance_staff(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_roles
    WHERE user_id = _uid
      AND role::text IN ('admin','finance','finance_manager','sales_manager','accountant')
  );
$$;

-- sales_orders policies
CREATE POLICY "so_select_tenant" ON public.sales_orders FOR SELECT TO authenticated
  USING (tenant_id = public.current_user_tenant_id());
CREATE POLICY "so_insert_tenant" ON public.sales_orders FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_user_tenant_id() AND created_by = auth.uid());
CREATE POLICY "so_update_finance_or_owner" ON public.sales_orders FOR UPDATE TO authenticated
  USING (tenant_id = public.current_user_tenant_id()
    AND (public.is_finance_staff(auth.uid()) OR (created_by = auth.uid() AND status = 'draft')));
CREATE POLICY "so_delete_finance" ON public.sales_orders FOR DELETE TO authenticated
  USING (tenant_id = public.current_user_tenant_id() AND public.is_finance_staff(auth.uid()));

-- sales_order_items follow parent
CREATE POLICY "soi_all" ON public.sales_order_items FOR ALL TO authenticated
  USING (EXISTS(SELECT 1 FROM public.sales_orders s WHERE s.id = sales_order_id AND s.tenant_id = public.current_user_tenant_id()))
  WITH CHECK (EXISTS(SELECT 1 FROM public.sales_orders s WHERE s.id = sales_order_id AND s.tenant_id = public.current_user_tenant_id()));

-- gst_invoices policies
CREATE POLICY "gi_select_tenant" ON public.gst_invoices FOR SELECT TO authenticated
  USING (tenant_id = public.current_user_tenant_id());
CREATE POLICY "gi_insert_tenant" ON public.gst_invoices FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_user_tenant_id() AND created_by = auth.uid());
CREATE POLICY "gi_update_finance_or_owner" ON public.gst_invoices FOR UPDATE TO authenticated
  USING (tenant_id = public.current_user_tenant_id()
    AND (public.is_finance_staff(auth.uid()) OR (created_by = auth.uid() AND status = 'draft')));
CREATE POLICY "gi_delete_finance" ON public.gst_invoices FOR DELETE TO authenticated
  USING (tenant_id = public.current_user_tenant_id() AND public.is_finance_staff(auth.uid()) AND status = 'draft');

CREATE POLICY "gii_all" ON public.gst_invoice_items FOR ALL TO authenticated
  USING (EXISTS(SELECT 1 FROM public.gst_invoices i WHERE i.id = invoice_id AND i.tenant_id = public.current_user_tenant_id()))
  WITH CHECK (EXISTS(SELECT 1 FROM public.gst_invoices i WHERE i.id = invoice_id AND i.tenant_id = public.current_user_tenant_id()));

CREATE POLICY "gip_select" ON public.gst_invoice_payments FOR SELECT TO authenticated
  USING (tenant_id = public.current_user_tenant_id());
CREATE POLICY "gip_insert" ON public.gst_invoice_payments FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_user_tenant_id() AND recorded_by = auth.uid());
CREATE POLICY "gip_delete" ON public.gst_invoice_payments FOR DELETE TO authenticated
  USING (tenant_id = public.current_user_tenant_id() AND public.is_finance_staff(auth.uid()));