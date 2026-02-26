
-- 1. Create departments table
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  department_name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for departments"
  ON public.departments FOR ALL
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- 2. Add department_id to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id);

-- 3. Add branch_id and department_id to projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id);

-- 4. Create indexes
CREATE INDEX IF NOT EXISTS idx_departments_tenant ON public.departments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_projects_branch ON public.projects(branch_id);
CREATE INDEX IF NOT EXISTS idx_projects_department ON public.projects(department_id);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department_id);

-- 5. Helper: get user branch_id
CREATE OR REPLACE FUNCTION public.get_user_branch_id(p_user_id UUID DEFAULT auth.uid())
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT branch_id FROM public.profiles WHERE id = p_user_id;
$$;

-- 6. Helper: get user department_id
CREATE OR REPLACE FUNCTION public.get_user_department_id(p_user_id UUID DEFAULT auth.uid())
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT department_id FROM public.profiles WHERE id = p_user_id;
$$;

-- 7. Helper: check project assignment
CREATE OR REPLACE FUNCTION public.is_assigned_to_project(p_user_id UUID, p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_assignments
    WHERE user_id = p_user_id AND project_id = p_project_id
  );
$$;

-- 8. Update projects SELECT RLS with branch/department awareness
DROP POLICY IF EXISTS "projects_select_v2" ON public.projects;

CREATE POLICY "projects_select_v3" ON public.projects FOR SELECT
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'founder') OR
    has_role(auth.uid(), 'tenant_admin') OR
    has_role(auth.uid(), 'sales_manager') OR
    (has_role(auth.uid(), 'branch_manager') AND (branch_id IS NULL OR branch_id = get_user_branch_id())) OR
    (has_role(auth.uid(), 'delivery_manager') AND (department_id IS NULL OR department_id = get_user_department_id())) OR
    (has_role(auth.uid(), 'delivery') AND is_assigned_to_project(auth.uid(), id)) OR
    project_manager_id = auth.uid() OR
    created_by = auth.uid() OR
    is_project_member(auth.uid(), id)
  )
);

-- Update projects UPDATE RLS
DROP POLICY IF EXISTS "projects_update_v2" ON public.projects;
CREATE POLICY "projects_update_v3" ON public.projects FOR UPDATE
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'founder') OR
    has_role(auth.uid(), 'tenant_admin') OR
    has_role(auth.uid(), 'sales_manager') OR
    (has_role(auth.uid(), 'branch_manager') AND (branch_id IS NULL OR branch_id = get_user_branch_id())) OR
    (has_role(auth.uid(), 'delivery_manager') AND (department_id IS NULL OR department_id = get_user_department_id())) OR
    project_manager_id = auth.uid() OR
    created_by = auth.uid() OR
    is_project_member(auth.uid(), id)
  )
)
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
