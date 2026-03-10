-- Security definer function to check if user is assigned to a task
CREATE OR REPLACE FUNCTION public.is_task_assignee(_user_id uuid, _task_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.task_assignments
    WHERE user_id = _user_id AND task_id = _task_id
  )
$$;

-- Security definer function to check if user has a manager-level role
CREATE OR REPLACE FUNCTION public.is_manager_role(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'founder', 'tenant_admin', 'branch_manager', 'sales_manager', 'delivery_manager', 'project_manager')
  )
$$;

-- Drop old tasks SELECT policy and create new one
DROP POLICY IF EXISTS "tasks_select_v2" ON public.tasks;
DROP POLICY IF EXISTS "tenant_delete" ON public.tasks;
DROP POLICY IF EXISTS "tenant_insert" ON public.tasks;
DROP POLICY IF EXISTS "tenant_update" ON public.tasks;

CREATE POLICY "tasks_select_v3" ON public.tasks
FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    -- Managers/Admins see all tasks
    is_manager_role(auth.uid())
    -- Owner sees their tasks
    OR owner_id = auth.uid()
    -- Creator sees tasks they created
    OR assigned_by = auth.uid()
    -- Multi-assigned users see their tasks
    OR is_task_assignee(auth.uid(), id)
    -- Project members see project tasks
    OR (project_id IS NOT NULL AND has_project_access(auth.uid(), project_id))
  )
);

-- Update tasks UPDATE policy
DROP POLICY IF EXISTS "Tenant isolated tasks UPDATE" ON public.tasks;
CREATE POLICY "tasks_update_v3" ON public.tasks
FOR UPDATE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    owner_id = auth.uid()
    OR assigned_by = auth.uid()
    OR is_task_assignee(auth.uid(), id)
    OR is_manager_role(auth.uid())
  )
)
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Update tasks DELETE policy
DROP POLICY IF EXISTS "Tenant isolated tasks DELETE" ON public.tasks;
CREATE POLICY "tasks_delete_v3" ON public.tasks
FOR DELETE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    owner_id = auth.uid()
    OR assigned_by = auth.uid()
    OR is_manager_role(auth.uid())
  )
);

-- Update tasks INSERT policy
DROP POLICY IF EXISTS "Tenant isolated tasks INSERT" ON public.tasks;
CREATE POLICY "tasks_insert_v3" ON public.tasks
FOR INSERT TO authenticated
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Fix time_entries: add role-based SELECT so non-managers only see their own
DROP POLICY IF EXISTS "Tenant isolation for time_entries" ON public.time_entries;
CREATE POLICY "time_entries_select_v2" ON public.time_entries
FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    is_manager_role(auth.uid())
    OR user_id = auth.uid()
  )
);
CREATE POLICY "time_entries_insert_v2" ON public.time_entries
FOR INSERT TO authenticated
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()) AND user_id = auth.uid());
CREATE POLICY "time_entries_update_v2" ON public.time_entries
FOR UPDATE TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (user_id = auth.uid() OR is_manager_role(auth.uid())))
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "time_entries_delete_v2" ON public.time_entries
FOR DELETE TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (user_id = auth.uid() OR is_manager_role(auth.uid())));

-- Fix subtasks: role-aware SELECT via parent task
DROP POLICY IF EXISTS "Tenant isolated subtasks" ON public.subtasks;
CREATE POLICY "subtasks_select_v2" ON public.subtasks
FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    is_manager_role(auth.uid())
    OR created_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
        AND (t.owner_id = auth.uid() OR t.assigned_by = auth.uid() OR is_task_assignee(auth.uid(), t.id))
    )
  )
);

-- Create task_attachments table
CREATE TABLE IF NOT EXISTS public.task_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size bigint,
  file_type text,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id),
  tenant_id uuid DEFAULT get_user_tenant_id(auth.uid()),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_attachments_select" ON public.task_attachments
FOR SELECT TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "task_attachments_insert" ON public.task_attachments
FOR INSERT TO authenticated
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()) AND uploaded_by = auth.uid());

CREATE POLICY "task_attachments_delete" ON public.task_attachments
FOR DELETE TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (uploaded_by = auth.uid() OR is_manager_role(auth.uid())));