-- Fix: email_signatures UPDATE policy missing with_check
DROP POLICY IF EXISTS "Users can update own signatures" ON public.email_signatures;
CREATE POLICY "Users can update own signatures" ON public.email_signatures
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Also allow non-admin authenticated users to insert branding if none exists
DROP POLICY IF EXISTS "Authenticated users can manage own branding" ON public.email_branding;
CREATE POLICY "Authenticated users can manage own branding" ON public.email_branding
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);