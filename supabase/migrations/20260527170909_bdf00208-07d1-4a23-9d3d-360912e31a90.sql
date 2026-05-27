CREATE OR REPLACE FUNCTION public.approve_visit(p_visit_id uuid, p_approve boolean, p_notes text DEFAULT NULL::text)
 RETURNS field_service_visits
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_visit public.field_service_visits;
  v_tenant UUID;
  v_role TEXT;
  v_is_mgr BOOLEAN;
  v_new_status TEXT;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.profiles WHERE id = auth.uid();
  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT role::text INTO v_role
  FROM public.user_roles
  WHERE user_id = auth.uid()
  ORDER BY CASE role::text
    WHEN 'super_admin' THEN 1
    WHEN 'founder' THEN 2
    WHEN 'tenant_admin' THEN 3
    WHEN 'admin' THEN 4
    WHEN 'branch_manager' THEN 5
    WHEN 'sales_manager' THEN 6
    WHEN 'delivery_manager' THEN 7
    WHEN 'project_manager' THEN 8
    WHEN 'operations_manager' THEN 9
    WHEN 'marketing_manager' THEN 10
    WHEN 'purchase_manager' THEN 11
    WHEN 'finance_manager' THEN 12
    WHEN 'hr_manager' THEN 13
    WHEN 'it_manager' THEN 14
    ELSE 99
  END
  LIMIT 1;

  v_is_mgr := EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role::text = ANY (ARRAY['admin','tenant_admin','founder','super_admin',
        'branch_manager','sales_manager','delivery_manager','project_manager',
        'operations_manager','marketing_manager','purchase_manager','finance_manager','hr_manager','it_manager'])
  );

  IF NOT v_is_mgr THEN
    RAISE EXCEPTION 'Only managers or admins can approve visits';
  END IF;

  SELECT * INTO v_visit FROM public.field_service_visits WHERE id = p_visit_id AND tenant_id = v_tenant;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found in your workspace';
  END IF;

  v_new_status := CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END;

  UPDATE public.field_service_visits
     SET approval_status = v_new_status,
         approved_by = auth.uid(),
         approved_at = now(),
         approval_notes = COALESCE(p_notes, approval_notes),
         updated_at = now()
   WHERE id = p_visit_id
   RETURNING * INTO v_visit;

  INSERT INTO public.visit_approvals(visit_id, tenant_id, action, actor_id, actor_role, notes)
  VALUES (p_visit_id, v_tenant, v_new_status, auth.uid(), COALESCE(v_role, 'user'), p_notes);

  RETURN v_visit;
END;
$function$;