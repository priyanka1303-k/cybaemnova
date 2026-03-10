
-- HR Activities table for task assignment, tracking, SLA, and time logging
CREATE TABLE public.hr_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  activity_type TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'pending',
  priority TEXT NOT NULL DEFAULT 'medium',
  assigned_to UUID REFERENCES public.profiles(id),
  created_by UUID REFERENCES public.profiles(id),
  job_opening_id UUID REFERENCES public.job_openings(id) ON DELETE SET NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id) ON DELETE SET NULL,
  due_date TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  sla_hours INTEGER DEFAULT 48,
  sla_breached BOOLEAN DEFAULT false,
  time_spent_minutes INTEGER DEFAULT 0,
  is_timer_running BOOLEAN DEFAULT false,
  timer_started_at TIMESTAMPTZ,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Activity Time Logs for detailed time tracking
CREATE TABLE public.hr_activity_time_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hr_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_activity_time_logs ENABLE ROW LEVEL SECURITY;

-- RLS for hr_activities: assigned users see their own, managers/admin see all
CREATE POLICY "hr_activities_select" ON public.hr_activities
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      assigned_to = auth.uid()
      OR created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'tenant_admin')
    )
  );

CREATE POLICY "hr_activities_insert" ON public.hr_activities
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "hr_activities_update" ON public.hr_activities
  FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      assigned_to = auth.uid()
      OR created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'tenant_admin')
    )
  );

CREATE POLICY "hr_activities_delete" ON public.hr_activities
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'tenant_admin')
    )
  );

-- RLS for time logs
CREATE POLICY "hr_activity_time_logs_select" ON public.hr_activity_time_logs
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "hr_activity_time_logs_insert" ON public.hr_activity_time_logs
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "hr_activity_time_logs_update" ON public.hr_activity_time_logs
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Indexes
CREATE INDEX idx_hr_activities_tenant ON public.hr_activities(tenant_id);
CREATE INDEX idx_hr_activities_assigned ON public.hr_activities(assigned_to);
CREATE INDEX idx_hr_activities_status ON public.hr_activities(status);
CREATE INDEX idx_hr_activities_due ON public.hr_activities(due_date);
CREATE INDEX idx_hr_activity_time_logs_activity ON public.hr_activity_time_logs(activity_id);
