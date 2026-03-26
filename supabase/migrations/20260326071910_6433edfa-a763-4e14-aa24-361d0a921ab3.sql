
-- Drop insecure RLS policies that reference user_metadata
DROP POLICY IF EXISTS "Users can view documentation in their tenant" ON public.documentation;
DROP POLICY IF EXISTS "Admins and managers can insert documentation" ON public.documentation;
DROP POLICY IF EXISTS "Admins and managers can update documentation" ON public.documentation;
DROP POLICY IF EXISTS "Admins can delete documentation" ON public.documentation;
DROP POLICY IF EXISTS "Users can view documentation logs in their tenant" ON public.documentation_logs;
DROP POLICY IF EXISTS "Users can insert documentation logs" ON public.documentation_logs;

-- Create secure RLS using profiles table lookup
CREATE POLICY "Users can view documentation in their tenant"
  ON public.documentation FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can insert documentation"
  ON public.documentation FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update documentation"
  ON public.documentation FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete documentation"
  ON public.documentation FOR DELETE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can view documentation logs"
  ON public.documentation_logs FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can insert documentation logs"
  ON public.documentation_logs FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
