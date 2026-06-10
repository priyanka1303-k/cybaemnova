
CREATE OR REPLACE FUNCTION public.get_user_tenant_id(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO v_tenant_id
  FROM public.profiles
  WHERE id = p_user_id;
  RETURN v_tenant_id;
END;
$function$;

-- Quarantine stray AI prospects tagged with the legacy fallback tenant
UPDATE public.ai_prospects
SET deleted_at = now()
WHERE tenant_id = '00000000-0000-0000-0000-000000000001'::uuid
  AND deleted_at IS NULL;

-- Drop the unscoped admin policy on support_tickets
DROP POLICY IF EXISTS "Admins can manage all tickets" ON public.support_tickets;

CREATE POLICY "Admins manage tenant tickets"
ON public.support_tickets
FOR ALL
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
    OR public.has_role(auth.uid(), 'it_manager'::app_role)
    OR public.has_role(auth.uid(), 'operations_manager'::app_role)
  )
)
WITH CHECK (
  tenant_id = public.get_user_tenant_id(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
    OR public.has_role(auth.uid(), 'it_manager'::app_role)
    OR public.has_role(auth.uid(), 'operations_manager'::app_role)
  )
);

DROP POLICY IF EXISTS "Admins can delete AI prospects" ON public.ai_prospects;
DROP POLICY IF EXISTS tenant_delete ON public.ai_prospects;
CREATE POLICY tenant_delete
ON public.ai_prospects
FOR DELETE
TO authenticated
USING (
  tenant_id = public.get_user_tenant_id(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
    OR public.has_role(auth.uid(), 'founder'::app_role)
  )
);
