
ALTER VIEW public.v_customer_engagement SET (security_invoker = on);
ALTER VIEW public.pbx_settings_public SET (security_invoker = on);
ALTER VIEW public.hr_recruiter_performance SET (security_invoker = on);

DROP POLICY IF EXISTS "Authenticated users can create identities" ON public.domain_email_identities;
CREATE POLICY "Users create identities in their tenant"
  ON public.domain_email_identities FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated can manage access" ON public.domain_email_identity_access;
CREATE POLICY "Users grant identity access as themselves"
  ON public.domain_email_identity_access FOR INSERT TO authenticated
  WITH CHECK (granted_by = auth.uid());

DROP POLICY IF EXISTS "Users can create follow-up tasks" ON public.email_follow_up_tasks;
CREATE POLICY "Users create their own follow-up tasks"
  ON public.email_follow_up_tasks FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE SCHEMA IF NOT EXISTS extensions;
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;
DO $$ BEGIN
  BEGIN EXECUTE 'ALTER EXTENSION pg_net SET SCHEMA extensions'; EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;
