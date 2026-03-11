
-- ===== VENDORS TABLE =====
CREATE TABLE public.vendors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  vendor_name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  gst_number TEXT,
  pan_number TEXT,
  bank_details JSONB,
  payment_terms TEXT,
  category TEXT DEFAULT 'general',
  rating INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for vendors" ON public.vendors
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ===== PURCHASE REQUESTS TABLE =====
CREATE TABLE public.purchase_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  request_number SERIAL,
  requested_by UUID NOT NULL REFERENCES public.profiles(id),
  department TEXT,
  item_name TEXT NOT NULL,
  item_description TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  estimated_budget NUMERIC(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  priority TEXT DEFAULT 'medium',
  reason TEXT,
  required_date DATE,
  status TEXT DEFAULT 'requested',
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  vendor_id UUID REFERENCES public.vendors(id),
  attachments JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for purchase_requests" ON public.purchase_requests
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ===== PURCHASE ORDERS TABLE =====
CREATE TABLE public.purchase_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  po_number SERIAL,
  purchase_request_id UUID REFERENCES public.purchase_requests(id),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  tax_amount NUMERIC(12,2) DEFAULT 0,
  discount_amount NUMERIC(12,2) DEFAULT 0,
  grand_total NUMERIC(12,2) DEFAULT 0,
  status TEXT DEFAULT 'draft',
  payment_status TEXT DEFAULT 'pending',
  payment_terms TEXT,
  delivery_date DATE,
  delivery_address TEXT,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for purchase_orders" ON public.purchase_orders
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ===== INDEXES =====
CREATE INDEX idx_vendors_tenant ON public.vendors(tenant_id);
CREATE INDEX idx_purchase_requests_tenant ON public.purchase_requests(tenant_id);
CREATE INDEX idx_purchase_requests_status ON public.purchase_requests(status);
CREATE INDEX idx_purchase_requests_requested_by ON public.purchase_requests(requested_by);
CREATE INDEX idx_purchase_orders_tenant ON public.purchase_orders(tenant_id);
CREATE INDEX idx_purchase_orders_vendor ON public.purchase_orders(vendor_id);
CREATE INDEX idx_purchase_orders_status ON public.purchase_orders(status);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.purchase_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.purchase_orders;
