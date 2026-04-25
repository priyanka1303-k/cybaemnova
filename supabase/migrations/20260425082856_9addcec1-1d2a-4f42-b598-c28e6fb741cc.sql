DROP POLICY IF EXISTS "tenant_hr_manage_settings" ON public.hr_application_settings;
CREATE POLICY "tenant_hr_manage_settings" ON public.hr_application_settings
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  );

DROP POLICY IF EXISTS "tenant_hr_manage_roles" ON public.hr_application_roles;
CREATE POLICY "tenant_hr_manage_roles" ON public.hr_application_roles
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  );

DROP POLICY IF EXISTS "tenant_hr_manage_questions" ON public.hr_application_questions;
CREATE POLICY "tenant_hr_manage_questions" ON public.hr_application_questions
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  );