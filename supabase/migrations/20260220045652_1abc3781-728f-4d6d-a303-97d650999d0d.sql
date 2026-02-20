
-- Fix audit_logs insert policy - restrict to authenticated users only
DROP POLICY IF EXISTS "tenant_insert" ON public.audit_logs;

CREATE POLICY "tenant_insert"
ON public.audit_logs FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);
