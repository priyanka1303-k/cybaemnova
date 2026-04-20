-- Public read (bucket is already public, but ensure SELECT policy)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Note attachments are publicly readable') THEN
    CREATE POLICY "Note attachments are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'note-attachments');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Authenticated users can upload note attachments') THEN
    CREATE POLICY "Authenticated users can upload note attachments"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'note-attachments');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Authenticated users can update their note attachments') THEN
    CREATE POLICY "Authenticated users can update their note attachments"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'note-attachments' AND owner = auth.uid());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Authenticated users can delete their note attachments') THEN
    CREATE POLICY "Authenticated users can delete their note attachments"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'note-attachments' AND owner = auth.uid());
  END IF;
END $$;