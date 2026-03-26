
-- Goods Received Notes table
CREATE TABLE public.goods_received_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  grn_number SERIAL,
  purchase_order_id UUID REFERENCES public.purchase_orders(id),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id),
  received_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_by UUID REFERENCES auth.users NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_ordered_qty NUMERIC DEFAULT 0,
  total_received_qty NUMERIC DEFAULT 0,
  total_rejected_qty NUMERIC DEFAULT 0,
  quality_status TEXT NOT NULL DEFAULT 'pending' CHECK (quality_status IN ('pending', 'accepted', 'partial', 'rejected')),
  inspection_notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'verified', 'closed')),
  attachments JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.goods_received_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for GRN" ON public.goods_received_notes
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Purchase Payments table
CREATE TABLE public.purchase_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  payment_number SERIAL,
  purchase_order_id UUID REFERENCES public.purchase_orders(id),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id),
  invoice_number TEXT,
  invoice_date TIMESTAMPTZ,
  invoice_amount NUMERIC NOT NULL DEFAULT 0,
  paid_amount NUMERIC NOT NULL DEFAULT 0,
  balance_amount NUMERIC GENERATED ALWAYS AS (invoice_amount - paid_amount) STORED,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_date TIMESTAMPTZ,
  payment_method TEXT DEFAULT 'bank_transfer',
  payment_reference TEXT,
  due_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'paid', 'overdue', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES auth.users NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for purchase payments" ON public.purchase_payments
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Purchase approval thresholds table
CREATE TABLE public.purchase_approval_thresholds (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  min_amount NUMERIC NOT NULL DEFAULT 0,
  max_amount NUMERIC,
  required_role TEXT NOT NULL DEFAULT 'purchase_manager',
  approval_level INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_approval_thresholds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for approval thresholds" ON public.purchase_approval_thresholds
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Enable realtime for new tables only
ALTER PUBLICATION supabase_realtime ADD TABLE public.goods_received_notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.purchase_payments;
