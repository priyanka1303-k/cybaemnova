
-- PO Approval Levels (multi-level approval config)
CREATE TABLE public.po_approval_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  level_order INTEGER NOT NULL DEFAULT 1,
  level_name TEXT NOT NULL DEFAULT 'Manager Approval',
  min_amount NUMERIC DEFAULT 0,
  max_amount NUMERIC DEFAULT NULL,
  required_role TEXT NOT NULL DEFAULT 'purchase_manager',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- PO Approvals (individual approval actions)
CREATE TABLE public.po_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  approval_level_id UUID REFERENCES public.po_approval_levels(id),
  level_order INTEGER NOT NULL DEFAULT 1,
  approver_id UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  comments TEXT,
  acted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- PO Status History (timeline tracking)
CREATE TABLE public.po_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID,
  comments TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.po_approval_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.po_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.po_status_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for po_approval_levels
CREATE POLICY "Tenant isolated po_approval_levels SELECT" ON public.po_approval_levels
  FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated po_approval_levels INSERT" ON public.po_approval_levels
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated po_approval_levels UPDATE" ON public.po_approval_levels
  FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- RLS policies for po_approvals
CREATE POLICY "Tenant isolated po_approvals SELECT" ON public.po_approvals
  FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated po_approvals INSERT" ON public.po_approvals
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated po_approvals UPDATE" ON public.po_approvals
  FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- RLS policies for po_status_history
CREATE POLICY "Tenant isolated po_status_history SELECT" ON public.po_status_history
  FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated po_status_history INSERT" ON public.po_status_history
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Enable realtime for status history
ALTER PUBLICATION supabase_realtime ADD TABLE public.po_status_history;
ALTER PUBLICATION supabase_realtime ADD TABLE public.po_approvals;

-- Create indexes
CREATE INDEX idx_po_approvals_order_id ON public.po_approvals(purchase_order_id);
CREATE INDEX idx_po_status_history_order_id ON public.po_status_history(purchase_order_id);
CREATE INDEX idx_po_approval_levels_tenant ON public.po_approval_levels(tenant_id);
