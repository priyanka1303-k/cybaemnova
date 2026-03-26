
-- Job opening assignments table
CREATE TABLE public.job_opening_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  job_opening_id UUID NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_opening_id, user_id)
);

ALTER TABLE public.job_opening_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view job assignments in their tenant"
ON public.job_opening_assignments FOR SELECT TO authenticated
USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "HR/Admin can insert job assignments"
ON public.job_opening_assignments FOR INSERT TO authenticated
WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "HR/Admin can delete job assignments"
ON public.job_opening_assignments FOR DELETE TO authenticated
USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Index for fast lookups
CREATE INDEX idx_job_opening_assignments_job ON public.job_opening_assignments(job_opening_id);
CREATE INDEX idx_job_opening_assignments_user ON public.job_opening_assignments(user_id);
