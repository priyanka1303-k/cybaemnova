
-- Purchase Activities (Tasks) table - mirrors hr_activities structure
CREATE TABLE public.purchase_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  title TEXT NOT NULL,
  description TEXT,
  activity_type TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'pending',
  priority TEXT NOT NULL DEFAULT 'medium',
  assigned_to UUID REFERENCES auth.users(id),
  created_by UUID REFERENCES auth.users(id),
  purchase_request_id UUID REFERENCES public.purchase_requests(id) ON DELETE SET NULL,
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  due_date TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  sla_hours INTEGER NOT NULL DEFAULT 24,
  sla_breached BOOLEAN NOT NULL DEFAULT false,
  time_spent_minutes INTEGER NOT NULL DEFAULT 0,
  is_timer_running BOOLEAN NOT NULL DEFAULT false,
  timer_started_at TIMESTAMPTZ,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.purchase_activities ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "purchase_activities_select" ON public.purchase_activities
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "purchase_activities_insert" ON public.purchase_activities
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "purchase_activities_update" ON public.purchase_activities
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "purchase_activities_delete" ON public.purchase_activities
  FOR DELETE TO authenticated USING (true);

-- Indexes
CREATE INDEX idx_purchase_activities_tenant ON public.purchase_activities(tenant_id);
CREATE INDEX idx_purchase_activities_assigned ON public.purchase_activities(assigned_to);
CREATE INDEX idx_purchase_activities_status ON public.purchase_activities(status);
CREATE INDEX idx_purchase_activities_pr ON public.purchase_activities(purchase_request_id);
CREATE INDEX idx_purchase_activities_po ON public.purchase_activities(purchase_order_id);
