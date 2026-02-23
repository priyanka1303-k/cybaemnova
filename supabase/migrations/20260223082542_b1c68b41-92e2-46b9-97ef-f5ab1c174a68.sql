
-- Fix leads SELECT policy to include all manager roles
DROP POLICY IF EXISTS "Tenant isolated leads SELECT" ON public.leads;
CREATE POLICY "Tenant isolated leads SELECT" ON public.leads
FOR SELECT TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    sales_executive_id = auth.uid()
    OR secondary_user_id = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix leads UPDATE policy to include all manager roles
DROP POLICY IF EXISTS "Tenant isolated leads UPDATE" ON public.leads;
CREATE POLICY "Tenant isolated leads UPDATE" ON public.leads
FOR UPDATE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    (sales_executive_id = auth.uid())
    OR (secondary_user_id = auth.uid() AND secondary_user_access = 'write')
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix leads DELETE policy to include all manager roles
DROP POLICY IF EXISTS "Tenant isolated leads DELETE" ON public.leads;
CREATE POLICY "Tenant isolated leads DELETE" ON public.leads
FOR DELETE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix closures SELECT policy to include all manager roles
DROP POLICY IF EXISTS "Tenant closures SELECT" ON public.closures;
CREATE POLICY "Tenant closures SELECT" ON public.closures
FOR SELECT TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    sales_executive_id = auth.uid()
    OR secondary_user_id = auth.uid()
    OR delivery_owner_id = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'delivery'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix closures UPDATE policy to include all manager roles
DROP POLICY IF EXISTS "Tenant closures UPDATE" ON public.closures;
CREATE POLICY "Tenant closures UPDATE" ON public.closures
FOR UPDATE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    (sales_executive_id = auth.uid() AND is_locked = false)
    OR (secondary_user_id = auth.uid() AND secondary_user_access = 'write' AND is_locked = false)
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix closures DELETE policy to include all manager roles
DROP POLICY IF EXISTS "Tenant closures DELETE" ON public.closures;
CREATE POLICY "Tenant closures DELETE" ON public.closures
FOR DELETE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Fix clients DELETE policy to include all manager roles
DROP POLICY IF EXISTS "Tenant isolated clients DELETE" ON public.clients;
CREATE POLICY "Tenant isolated clients DELETE" ON public.clients
FOR DELETE TO authenticated
USING (
  (tenant_id = get_user_tenant_id(auth.uid())) AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'founder'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

-- Also fix profiles UPDATE policy to include tenant_admin and sales_manager
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles" ON public.profiles
FOR UPDATE TO authenticated
USING (
  auth.uid() = id
  OR has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'tenant_admin'::app_role)
);
