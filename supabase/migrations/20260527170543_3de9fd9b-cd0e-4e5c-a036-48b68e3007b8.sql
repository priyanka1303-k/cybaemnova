CREATE OR REPLACE FUNCTION public.is_manager_role(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN (
        'admin'::public.app_role,
        'founder'::public.app_role,
        'tenant_admin'::public.app_role,
        'super_admin'::public.app_role,
        'branch_manager'::public.app_role,
        'sales_manager'::public.app_role,
        'delivery_manager'::public.app_role,
        'project_manager'::public.app_role,
        'marketing_manager'::public.app_role,
        'purchase_manager'::public.app_role,
        'finance_manager'::public.app_role,
        'operations_manager'::public.app_role,
        'it_manager'::public.app_role
      )
  )
$$;