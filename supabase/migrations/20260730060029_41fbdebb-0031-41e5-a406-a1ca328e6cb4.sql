
DROP POLICY IF EXISTS "Anyone can view chat attachments" ON storage.objects;
CREATE POLICY "Signed-in users view chat attachments"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'chat-attachments');

DROP POLICY IF EXISTS "Note attachments are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "note_attachments_public_read" ON storage.objects;
CREATE POLICY "Signed-in users view note attachments"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'note-attachments');

DROP POLICY IF EXISTS "Public can view applicant resumes" ON storage.objects;
CREATE POLICY "Signed-in users view applicant resumes"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'applicant-resumes');

CREATE SCHEMA IF NOT EXISTS extensions;
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;
