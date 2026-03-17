-- Tighten lead visibility so tenant users only see leads they own or are assigned,
-- while elevated sales/admin roles retain tenant-wide visibility.

DROP POLICY IF EXISTS tenant_select ON public.leads;
DROP POLICY IF EXISTS "Tenant isolated leads SELECT" ON public.leads;

CREATE POLICY "Leads role scoped select"
ON public.leads
FOR SELECT
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id(auth.uid())
  AND (
    created_by_user_id = auth.uid()
    OR created_by = auth.uid()
    OR sales_executive_id = auth.uid()
    OR secondary_user_id = auth.uid()
    OR partner_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.lead_assignments la
      WHERE la.lead_id = leads.id
        AND la.user_id = auth.uid()
        AND la.tenant_id = public.get_user_tenant_id(auth.uid())
    )
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'branch_manager'::public.app_role)
    OR public.has_role(auth.uid(), 'sales_manager'::public.app_role)
    OR public.has_role(auth.uid(), 'marketing_manager'::public.app_role)
  )
);