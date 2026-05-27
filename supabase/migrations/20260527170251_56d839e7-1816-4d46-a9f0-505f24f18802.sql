CREATE OR REPLACE FUNCTION public.user_is_assigned_to_visit(_visit_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.visit_engineer_assignments vea
    WHERE vea.visit_id = _visit_id
      AND vea.engineer_id = _user_id
  )
$$;

DROP POLICY IF EXISTS "field_service_visits_tenant" ON public.field_service_visits;
DROP POLICY IF EXISTS "field_service_visits_select_restricted" ON public.field_service_visits;
DROP POLICY IF EXISTS "field_service_visits_insert_tenant" ON public.field_service_visits;
DROP POLICY IF EXISTS "field_service_visits_update_restricted" ON public.field_service_visits;
DROP POLICY IF EXISTS "field_service_visits_delete_managers" ON public.field_service_visits;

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
    OR public.user_is_assigned_to_visit(id, auth.uid())
  )
);

CREATE POLICY "field_service_visits_insert_tenant"
ON public.field_service_visits
FOR INSERT
TO authenticated
WITH CHECK (
  tenant_id = public.get_user_tenant_id()
  AND (
    public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
    OR assigned_user_id = auth.uid()
  )
);

CREATE POLICY "field_service_visits_update_restricted"
ON public.field_service_visits
FOR UPDATE
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id()
  AND (
    public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
    OR assigned_user_id = auth.uid()
    OR public.user_is_assigned_to_visit(id, auth.uid())
  )
)
WITH CHECK (
  tenant_id = public.get_user_tenant_id()
  AND (
    public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
    OR assigned_user_id = auth.uid()
    OR public.user_is_assigned_to_visit(id, auth.uid())
  )
);

CREATE POLICY "field_service_visits_delete_managers"
ON public.field_service_visits
FOR DELETE
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id()
  AND (
    public.is_manager_role(auth.uid())
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::public.app_role)
    OR public.has_role(auth.uid(), 'founder'::public.app_role)
  )
);