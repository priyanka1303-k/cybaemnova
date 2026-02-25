-- Drop existing overly-permissive SELECT policies on projects
DROP POLICY IF EXISTS "Users can view projects in their tenant" ON public.projects;
DROP POLICY IF EXISTS "tenant_select" ON public.projects;

-- Create a restrictive SELECT policy: only assigned PM, created_by, or elevated roles
CREATE POLICY "projects_select_restricted"
ON public.projects
FOR SELECT
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    project_manager_id = auth.uid()
    OR created_by = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Also tighten UPDATE: only PM, created_by, or elevated roles
DROP POLICY IF EXISTS "Users can update projects in their tenant" ON public.projects;
DROP POLICY IF EXISTS "tenant_update" ON public.projects;

CREATE POLICY "projects_update_restricted"
ON public.projects
FOR UPDATE
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    project_manager_id = auth.uid()
    OR created_by = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
)
WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
);