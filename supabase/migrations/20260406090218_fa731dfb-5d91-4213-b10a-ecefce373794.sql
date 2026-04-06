-- Drop the restrictive UPDATE policy
DROP POLICY IF EXISTS "Tenant isolated leads UPDATE" ON public.leads;

-- Recreate with proper access for creators and assigned users
CREATE POLICY "Tenant isolated leads UPDATE" ON public.leads
FOR UPDATE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid()))
  AND (
    (created_by_user_id = auth.uid())
    OR (created_by = auth.uid())
    OR (sales_executive_id = auth.uid())
    OR ((secondary_user_id = auth.uid()) AND (secondary_user_access = 'write'))
    OR EXISTS (
      SELECT 1 FROM lead_assignments la
      WHERE la.lead_id = leads.id
        AND la.user_id = auth.uid()
        AND la.tenant_id = get_user_tenant_id(auth.uid())
    )
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);