
-- Allow tenant users to READ the shared system role catalog (templates),
-- while keeping writes tenant-scoped. Roles are stored in a single shared
-- tenant (00000000-0000-0000-0000-000000000001) and re-used by all tenants.
DROP POLICY IF EXISTS tenant_isolation_clamp ON public.custom_roles;

-- Restrictive clamp ONLY for writes (insert/update/delete) — keeps tenant boundaries
CREATE POLICY tenant_isolation_clamp_write
ON public.custom_roles
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  tenant_id IS NULL
  OR tenant_id::text = (public.get_user_tenant_id(auth.uid()))::text
  OR tenant_id = '00000000-0000-0000-0000-000000000001'::uuid
  OR public.is_super_admin(auth.uid())
)
WITH CHECK (
  tenant_id IS NULL
  OR tenant_id::text = (public.get_user_tenant_id(auth.uid()))::text
  OR public.is_super_admin(auth.uid())
);
