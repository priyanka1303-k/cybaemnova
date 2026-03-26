
-- Department Budgets table
CREATE TABLE public.department_budgets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  department TEXT NOT NULL,
  fiscal_year TEXT NOT NULL DEFAULT to_char(now(), 'YYYY'),
  total_budget NUMERIC NOT NULL DEFAULT 0,
  used_amount NUMERIC NOT NULL DEFAULT 0,
  reserved_amount NUMERIC NOT NULL DEFAULT 0,
  remaining_amount NUMERIC GENERATED ALWAYS AS (total_budget - used_amount - reserved_amount) STORED,
  currency TEXT NOT NULL DEFAULT 'INR',
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_by UUID REFERENCES auth.users,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, department, fiscal_year)
);

ALTER TABLE public.department_budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for department_budgets" ON public.department_budgets
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Procurement Inventory table
CREATE TABLE public.procurement_inventory (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  item_name TEXT NOT NULL,
  item_description TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  sku TEXT,
  quantity NUMERIC NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'pcs',
  unit_cost NUMERIC DEFAULT 0,
  total_value NUMERIC GENERATED ALWAYS AS (quantity * unit_cost) STORED,
  location TEXT,
  grn_id UUID REFERENCES public.goods_received_notes(id),
  purchase_order_id UUID REFERENCES public.purchase_orders(id),
  vendor_id UUID REFERENCES public.vendors(id),
  assigned_to UUID REFERENCES auth.users,
  assigned_type TEXT DEFAULT 'unassigned' CHECK (assigned_type IN ('unassigned', 'employee', 'client', 'department')),
  assigned_entity_id TEXT,
  asset_linked BOOLEAN NOT NULL DEFAULT false,
  asset_id TEXT,
  status TEXT NOT NULL DEFAULT 'in_stock' CHECK (status IN ('in_stock', 'assigned', 'consumed', 'returned', 'damaged')),
  warranty_expiry TIMESTAMPTZ,
  notes TEXT,
  created_by UUID REFERENCES auth.users,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.procurement_inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for procurement_inventory" ON public.procurement_inventory
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.department_budgets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.procurement_inventory;
