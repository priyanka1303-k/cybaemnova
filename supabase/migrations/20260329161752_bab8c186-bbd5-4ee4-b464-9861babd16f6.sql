-- Drop and recreate prospect RLS policies with tenant isolation
DROP POLICY IF EXISTS "prospects_select_v2" ON public.prospects;
DROP POLICY IF EXISTS "prospects_update_v2" ON public.prospects;
DROP POLICY IF EXISTS "prospects_delete_v2" ON public.prospects;
DROP POLICY IF EXISTS "Authenticated users can insert prospects" ON public.prospects;

-- SELECT: tenant-scoped + role-based
CREATE POLICY "prospects_select_tenant" ON public.prospects
FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    is_manager_role(auth.uid())
    OR assigned_sales_executive_id = auth.uid()
    OR created_by_user_id = auth.uid()
    OR is_prospect_assignee(auth.uid(), id)
    OR (assigned_sales_executive_id IS NULL AND source = 'ai_auto_discovery'::prospect_source)
  )
);

-- INSERT: tenant-scoped
CREATE POLICY "prospects_insert_tenant" ON public.prospects
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR has_role(auth.uid(), 'sales_executive'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'lead_partner'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
  )
);

-- UPDATE: tenant-scoped
CREATE POLICY "prospects_update_tenant" ON public.prospects
FOR UPDATE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    is_manager_role(auth.uid())
    OR assigned_sales_executive_id = auth.uid()
    OR created_by_user_id = auth.uid()
    OR is_prospect_assignee(auth.uid(), id)
  )
);

-- DELETE: tenant-scoped, manager only
CREATE POLICY "prospects_delete_tenant" ON public.prospects
FOR DELETE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND is_manager_role(auth.uid())
);

-- Also fix call_lists RLS to include tenant isolation
DROP POLICY IF EXISTS "Admin can manage call lists" ON public.call_lists;
DROP POLICY IF EXISTS "Admin can view all call lists" ON public.call_lists;
DROP POLICY IF EXISTS "Sales can view assigned call lists" ON public.call_lists;

CREATE POLICY "call_lists_select_tenant" ON public.call_lists
FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
);

CREATE POLICY "call_lists_insert_tenant" ON public.call_lists
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
);

CREATE POLICY "call_lists_update_tenant" ON public.call_lists
FOR UPDATE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
);

CREATE POLICY "call_lists_delete_tenant" ON public.call_lists
FOR DELETE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND is_manager_role(auth.uid())
);