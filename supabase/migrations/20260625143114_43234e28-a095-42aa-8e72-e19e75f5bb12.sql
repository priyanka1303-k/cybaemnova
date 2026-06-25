
DO $$ BEGIN
  CREATE POLICY "auditor read cycles" ON public.appraisal_cycles FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'auditor'::public.app_role) AND tenant_id = public.get_user_tenant_id(auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "auditor read appraisals" ON public.appraisals FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'auditor'::public.app_role) AND tenant_id = public.get_user_tenant_id(auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "auditor read responses" ON public.appraisal_responses FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'auditor'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "auditor read activity log" ON public.appraisal_activity_log FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'auditor'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "auditor read signatures" ON public.appraisal_signatures FOR SELECT TO authenticated
    USING (public.has_role(auth.uid(), 'auditor'::public.app_role));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
