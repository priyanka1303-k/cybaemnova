
-- Purchase Request Assignments
CREATE TABLE public.purchase_request_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_request_id UUID NOT NULL REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tenant_id UUID,
  UNIQUE(purchase_request_id, user_id)
);

ALTER TABLE public.purchase_request_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view purchase_request_assignments"
  ON public.purchase_request_assignments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert purchase_request_assignments"
  ON public.purchase_request_assignments FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can delete purchase_request_assignments"
  ON public.purchase_request_assignments FOR DELETE TO authenticated USING (true);

-- Purchase Order Assignments
CREATE TABLE public.purchase_order_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tenant_id UUID,
  UNIQUE(purchase_order_id, user_id)
);

ALTER TABLE public.purchase_order_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view purchase_order_assignments"
  ON public.purchase_order_assignments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert purchase_order_assignments"
  ON public.purchase_order_assignments FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can delete purchase_order_assignments"
  ON public.purchase_order_assignments FOR DELETE TO authenticated USING (true);

-- Vendor Assignments
CREATE TABLE public.vendor_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tenant_id UUID,
  UNIQUE(vendor_id, user_id)
);

ALTER TABLE public.vendor_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view vendor_assignments"
  ON public.vendor_assignments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert vendor_assignments"
  ON public.vendor_assignments FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can delete vendor_assignments"
  ON public.vendor_assignments FOR DELETE TO authenticated USING (true);

-- Purchase Task (Activity) Assignments
CREATE TABLE public.purchase_task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_activity_id UUID NOT NULL REFERENCES public.purchase_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tenant_id UUID,
  UNIQUE(purchase_activity_id, user_id)
);

ALTER TABLE public.purchase_task_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view purchase_task_assignments"
  ON public.purchase_task_assignments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert purchase_task_assignments"
  ON public.purchase_task_assignments FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can delete purchase_task_assignments"
  ON public.purchase_task_assignments FOR DELETE TO authenticated USING (true);
