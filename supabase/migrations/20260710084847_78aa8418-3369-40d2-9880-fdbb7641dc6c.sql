
CREATE POLICY "Users read own inventory export files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'inventory-exports'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_manager_role(auth.uid())
    )
  );
