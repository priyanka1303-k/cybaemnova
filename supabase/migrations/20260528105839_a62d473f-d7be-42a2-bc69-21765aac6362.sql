DROP POLICY IF EXISTS "field_service_visits_insert_tenant" ON public.field_service_visits;

CREATE POLICY "field_service_visits_insert_tenant"
ON public.field_service_visits
FOR INSERT
TO authenticated
WITH CHECK (
  tenant_id = public.get_user_tenant_id()
  AND (
    created_by = auth.uid()
    OR assigned_user_id = auth.uid()
    OR public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
  )
);

DROP POLICY IF EXISTS "field_service_visits_select_restricted" ON public.field_service_visits;
CREATE POLICY "field_service_visits_select_restricted"
ON public.field_service_visits
FOR SELECT
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id()
  AND (
    public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
    OR assigned_user_id = auth.uid()
    OR created_by = auth.uid()
    OR public.user_is_assigned_to_visit(id, auth.uid())
  )
);