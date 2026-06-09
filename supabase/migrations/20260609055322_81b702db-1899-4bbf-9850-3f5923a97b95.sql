
DROP POLICY IF EXISTS "Authenticated users can view vendor_assignments" ON public.vendor_assignments;
DROP POLICY IF EXISTS "Authenticated users can view purchase_order_assignments" ON public.purchase_order_assignments;
DROP POLICY IF EXISTS "Authenticated users can view purchase_task_assignments" ON public.purchase_task_assignments;
DROP POLICY IF EXISTS "Authenticated users can view purchase_request_assignments" ON public.purchase_request_assignments;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vendor_assignments' AND policyname='Tenant users can view vendor_assignments') THEN
    CREATE POLICY "Tenant users can view vendor_assignments" ON public.vendor_assignments
      FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_order_assignments' AND policyname='Tenant users can view purchase_order_assignments') THEN
    CREATE POLICY "Tenant users can view purchase_order_assignments" ON public.purchase_order_assignments
      FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_task_assignments' AND policyname='Tenant users can view purchase_task_assignments') THEN
    CREATE POLICY "Tenant users can view purchase_task_assignments" ON public.purchase_task_assignments
      FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_request_assignments' AND policyname='Tenant users can view purchase_request_assignments') THEN
    CREATE POLICY "Tenant users can view purchase_request_assignments" ON public.purchase_request_assignments
      FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
  END IF;
END $$;

DROP POLICY IF EXISTS "Users view field values" ON public.custom_field_values;
CREATE POLICY "Tenant users view field values" ON public.custom_field_values
  FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);

DROP POLICY IF EXISTS "Authenticated users can manage own branding" ON public.email_branding;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='email_branding' AND policyname='Tenant users can view email_branding') THEN
    CREATE POLICY "Tenant users can view email_branding" ON public.email_branding
      FOR SELECT TO authenticated USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='email_branding' AND policyname='Tenant admins can manage email_branding') THEN
    CREATE POLICY "Tenant admins can manage email_branding" ON public.email_branding
      FOR ALL TO authenticated
      USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text
        AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'founder') OR public.has_role(auth.uid(),'super_admin')))
      WITH CHECK (tenant_id::text = public.get_user_tenant_id(auth.uid())::text
        AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'founder') OR public.has_role(auth.uid(),'super_admin')));
  END IF;
END $$;

DROP POLICY IF EXISTS "Auth users manage assignment tracker" ON public.lead_assignment_tracker;
CREATE POLICY "Tenant users manage assignment tracker" ON public.lead_assignment_tracker
  FOR ALL TO authenticated
  USING (tenant_id::text = public.get_user_tenant_id(auth.uid())::text)
  WITH CHECK (tenant_id::text = public.get_user_tenant_id(auth.uid())::text);
