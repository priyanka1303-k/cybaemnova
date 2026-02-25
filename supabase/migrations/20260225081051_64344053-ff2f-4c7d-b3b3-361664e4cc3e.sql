
-- 1. Create project_assignments table
CREATE TABLE public.project_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

-- 2. Enable RLS
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;

-- 3. Helper function: check if user is assigned to a project (SECURITY DEFINER to avoid recursion)
CREATE OR REPLACE FUNCTION public.is_project_member(_user_id UUID, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_assignments
    WHERE user_id = _user_id AND project_id = _project_id
  )
$$;

-- 4. Helper function: check if user is project manager
CREATE OR REPLACE FUNCTION public.is_project_manager(_user_id UUID, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = _project_id AND project_manager_id = _user_id
  )
$$;

-- 5. RLS for project_assignments
CREATE POLICY "project_assignments_select" ON public.project_assignments
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR user_id = auth.uid()
    OR is_project_manager(auth.uid(), project_id)
  )
);

CREATE POLICY "project_assignments_insert" ON public.project_assignments
FOR INSERT WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR is_project_manager(auth.uid(), project_id)
  )
);

CREATE POLICY "project_assignments_delete" ON public.project_assignments
FOR DELETE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR is_project_manager(auth.uid(), project_id)
  )
);

-- 6. Drop old projects SELECT/UPDATE policies and replace with assignment-aware ones
DROP POLICY IF EXISTS "projects_select_restricted" ON public.projects;
DROP POLICY IF EXISTS "projects_update_restricted" ON public.projects;

CREATE POLICY "projects_select_v2" ON public.projects
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR project_manager_id = auth.uid()
    OR created_by = auth.uid()
    OR is_project_member(auth.uid(), id)
  )
);

CREATE POLICY "projects_update_v2" ON public.projects
FOR UPDATE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR project_manager_id = auth.uid()
    OR created_by = auth.uid()
    OR is_project_member(auth.uid(), id)
  )
) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
