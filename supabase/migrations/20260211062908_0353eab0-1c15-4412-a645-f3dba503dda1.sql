
-- =====================================================
-- PART 1: PROJECTS TABLE
-- =====================================================

CREATE TYPE public.project_status AS ENUM ('active', 'on_hold', 'completed', 'cancelled');
CREATE TYPE public.project_billable_type AS ENUM ('fixed', 'time_and_material');

CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_name TEXT NOT NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id),
  deal_id UUID REFERENCES public.closures(id),
  start_date DATE,
  end_date DATE,
  project_manager_id UUID NOT NULL REFERENCES public.profiles(id),
  status public.project_status NOT NULL DEFAULT 'active',
  budget NUMERIC(12,2),
  estimated_hours NUMERIC(8,2),
  billable_type public.project_billable_type NOT NULL DEFAULT 'fixed',
  currency TEXT DEFAULT 'INR',
  description TEXT,
  tenant_id UUID DEFAULT get_user_tenant_id(auth.uid()),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view projects in their tenant"
  ON public.projects FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can create projects in their tenant"
  ON public.projects FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can update projects in their tenant"
  ON public.projects FOR UPDATE
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Admins can delete projects"
  ON public.projects FOR DELETE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- PART 2: UPGRADE TASKS TABLE
-- =====================================================

-- Add project linkage and time tracking fields to existing tasks table
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id),
  ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(8,2),
  ADD COLUMN IF NOT EXISTS is_billable BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS parent_task_id UUID REFERENCES public.tasks(id),
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_parent_task_id ON public.tasks(parent_task_id);

-- =====================================================
-- PART 3: TASK COMMENTS TABLE
-- =====================================================

CREATE TABLE public.task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  tenant_id UUID DEFAULT get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view comments in their tenant"
  ON public.task_comments FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can create comments"
  ON public.task_comments FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can update own comments"
  ON public.task_comments FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own comments"
  ON public.task_comments FOR DELETE
  USING (user_id = auth.uid());

-- =====================================================
-- PART 4: TIME ENTRIES TABLE
-- =====================================================

CREATE TABLE public.time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  project_id UUID NOT NULL REFERENCES public.projects(id),
  task_id UUID REFERENCES public.tasks(id),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  is_billable BOOLEAN DEFAULT true,
  is_manual BOOLEAN DEFAULT false,
  manual_reason TEXT,
  notes TEXT,
  is_running BOOLEAN DEFAULT false,
  tenant_id UUID DEFAULT get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view time entries in their tenant"
  ON public.time_entries FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can create time entries"
  ON public.time_entries FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "Users can update own time entries"
  ON public.time_entries FOR UPDATE
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete time entries"
  ON public.time_entries FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_time_entries_user ON public.time_entries(user_id);
CREATE INDEX idx_time_entries_project ON public.time_entries(project_id);
CREATE INDEX idx_time_entries_running ON public.time_entries(user_id, is_running) WHERE is_running = true;

CREATE TRIGGER update_time_entries_updated_at
  BEFORE UPDATE ON public.time_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- PART 5: TIME ENTRY AUDIT LOG
-- =====================================================

CREATE TABLE public.time_entry_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  time_entry_id UUID NOT NULL REFERENCES public.time_entries(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  old_values JSONB,
  new_values JSONB,
  tenant_id UUID DEFAULT get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.time_entry_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view audit in their tenant"
  ON public.time_entry_audit FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "System can insert audit"
  ON public.time_entry_audit FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- =====================================================
-- PART 6: FUNCTION – Enforce single active timer per user
-- =====================================================

CREATE OR REPLACE FUNCTION public.enforce_single_active_timer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_running = true THEN
    IF EXISTS (
      SELECT 1 FROM public.time_entries
      WHERE user_id = NEW.user_id
        AND is_running = true
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'User already has an active timer running';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_single_timer
  BEFORE INSERT OR UPDATE ON public.time_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_active_timer();
