
-- Drop the overly permissive generic policies that bypass ownership checks
DROP POLICY IF EXISTS "tenant_select" ON public.closures;
DROP POLICY IF EXISTS "tenant_update" ON public.closures;
DROP POLICY IF EXISTS "tenant_delete" ON public.closures;
DROP POLICY IF EXISTS "tenant_insert" ON public.closures;

-- Drop existing specific policies to recreate with created_by included
DROP POLICY IF EXISTS "Tenant closures SELECT" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures INSERT" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures UPDATE" ON public.closures;
DROP POLICY IF EXISTS "Tenant closures DELETE" ON public.closures;

-- SELECT: owner (created_by, sales_executive_id, secondary_user_id, delivery_owner_id) OR manager roles
CREATE POLICY "Tenant closures SELECT" ON public.closures
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    sales_executive_id = auth.uid()
    OR created_by = auth.uid()
    OR secondary_user_id = auth.uid()
    OR delivery_owner_id = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR has_role(auth.uid(), 'delivery'::app_role)
    OR has_role(auth.uid(), 'delivery_manager'::app_role)
    OR has_role(auth.uid(), 'accounts'::app_role)
    OR has_role(auth.uid(), 'finance'::app_role)
    OR has_role(auth.uid(), 'finance_manager'::app_role)
  )
);

-- INSERT: any tenant user can create
CREATE POLICY "Tenant closures INSERT" ON public.closures
FOR INSERT WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
);

-- UPDATE: owner (if not locked) OR manager roles
CREATE POLICY "Tenant closures UPDATE" ON public.closures
FOR UPDATE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    ((sales_executive_id = auth.uid() OR created_by = auth.uid()) AND is_locked = false)
    OR (secondary_user_id = auth.uid() AND secondary_user_access = 'write' AND is_locked = false)
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- DELETE: admin roles only
CREATE POLICY "Tenant closures DELETE" ON public.closures
FOR DELETE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);
