
-- Payment milestones table linked to closures (deals)
CREATE TABLE public.payment_milestones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  closure_id UUID NOT NULL REFERENCES public.closures(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  milestone_order INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT,
  percentage NUMERIC(5,2) NOT NULL CHECK (percentage > 0 AND percentage <= 100),
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'invoiced', 'received', 'overdue', 'cancelled')),
  received_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  received_date DATE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id),
  tenant_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_payment_milestones_closure ON public.payment_milestones(closure_id);
CREATE INDEX idx_payment_milestones_project ON public.payment_milestones(project_id);
CREATE INDEX idx_payment_milestones_tenant ON public.payment_milestones(tenant_id);
CREATE INDEX idx_payment_milestones_status ON public.payment_milestones(status);

-- Enable RLS
ALTER TABLE public.payment_milestones ENABLE ROW LEVEL SECURITY;

-- Tenant-isolated RLS policies
CREATE POLICY "Users can view milestones in tenant"
  ON public.payment_milestones FOR SELECT
  TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Users can insert milestones in tenant"
  ON public.payment_milestones FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Users can update milestones in tenant"
  ON public.payment_milestones FOR UPDATE
  TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Users can delete milestones in tenant"
  ON public.payment_milestones FOR DELETE
  TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_milestones;
