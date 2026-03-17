
-- ============================================
-- FIX: purchase_activities - Add tenant isolation
-- ============================================
DROP POLICY IF EXISTS "purchase_activities_select" ON public.purchase_activities;
DROP POLICY IF EXISTS "purchase_activities_insert" ON public.purchase_activities;
DROP POLICY IF EXISTS "purchase_activities_update" ON public.purchase_activities;
DROP POLICY IF EXISTS "purchase_activities_delete" ON public.purchase_activities;

CREATE POLICY "purchase_activities_select" ON public.purchase_activities
  FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "purchase_activities_insert" ON public.purchase_activities
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "purchase_activities_update" ON public.purchase_activities
  FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
    created_by = auth.uid() OR assigned_to = auth.uid() OR
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'tenant_admin', 'purchase_manager'))
  ))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "purchase_activities_delete" ON public.purchase_activities
  FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
    created_by = auth.uid() OR
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'tenant_admin', 'purchase_manager'))
  ));

-- ============================================
-- FIX: purchase_order_assignments - Add tenant isolation
-- ============================================
DROP POLICY IF EXISTS "Authenticated users can insert purchase_order_assignments" ON public.purchase_order_assignments;
DROP POLICY IF EXISTS "Authenticated users can delete purchase_order_assignments" ON public.purchase_order_assignments;

CREATE POLICY "tenant_insert_po_assignments" ON public.purchase_order_assignments
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_delete_po_assignments" ON public.purchase_order_assignments
  FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ============================================
-- FIX: purchase_request_assignments - Add tenant isolation
-- ============================================
DROP POLICY IF EXISTS "Authenticated users can insert purchase_request_assignments" ON public.purchase_request_assignments;
DROP POLICY IF EXISTS "Authenticated users can delete purchase_request_assignments" ON public.purchase_request_assignments;

CREATE POLICY "tenant_insert_pr_assignments" ON public.purchase_request_assignments
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_delete_pr_assignments" ON public.purchase_request_assignments
  FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ============================================
-- FIX: purchase_task_assignments - Add tenant isolation
-- ============================================
DROP POLICY IF EXISTS "Authenticated users can insert purchase_task_assignments" ON public.purchase_task_assignments;
DROP POLICY IF EXISTS "Authenticated users can delete purchase_task_assignments" ON public.purchase_task_assignments;

CREATE POLICY "tenant_insert_pt_assignments" ON public.purchase_task_assignments
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_delete_pt_assignments" ON public.purchase_task_assignments
  FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- ============================================
-- FIX: vendor_assignments - Add tenant isolation
-- ============================================
DROP POLICY IF EXISTS "Authenticated users can insert vendor_assignments" ON public.vendor_assignments;
DROP POLICY IF EXISTS "Authenticated users can delete vendor_assignments" ON public.vendor_assignments;

CREATE POLICY "tenant_insert_vendor_assignments" ON public.vendor_assignments
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_delete_vendor_assignments" ON public.vendor_assignments
  FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
