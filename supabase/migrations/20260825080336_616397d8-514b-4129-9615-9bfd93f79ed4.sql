
-- 1) hr_application_settings: no blanket public read of all columns
DROP POLICY IF EXISTS "public_read_settings_branding" ON public.hr_application_settings;
DROP POLICY IF EXISTS "public_read_enabled_settings" ON public.hr_application_settings;

REVOKE SELECT ON public.hr_application_settings FROM anon;
GRANT SELECT (id, tenant_id, form_slug, enabled, title, description, questions,
  company_name, tagline, logo_url, banner_url, primary_color, accent_color, font_family)
  ON public.hr_application_settings TO anon;

CREATE POLICY "public_read_enabled_settings" ON public.hr_application_settings
  FOR SELECT TO anon USING (true);

-- 2) note-attachments: scope to per-user folder
DROP POLICY IF EXISTS "note_attachments_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload note attachments" ON storage.objects;
DROP POLICY IF EXISTS "Signed-in users view note attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update their note attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete their note attachments" ON storage.objects;

CREATE POLICY "note_attachments_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'note-attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "note_attachments_owner_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'note-attachments'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR owner = auth.uid()));

-- 3) realtime.messages: scope topics to the caller / their tenant
DROP POLICY IF EXISTS "Authenticated users can read realtime messages" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated users can send realtime messages" ON realtime.messages;

CREATE POLICY "Scoped realtime read" ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    realtime.topic() LIKE ('user:' || auth.uid()::text || '%')
    OR realtime.topic() LIKE ('tenant:' || coalesce(public.get_user_tenant_id(auth.uid())::text, '-') || '%')
  );

CREATE POLICY "Scoped realtime send" ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    realtime.topic() LIKE ('user:' || auth.uid()::text || '%')
    OR realtime.topic() LIKE ('tenant:' || coalesce(public.get_user_tenant_id(auth.uid())::text, '-') || '%')
  );
