-- Recreate insert policies to apply to public role with auth check
DROP POLICY IF EXISTS notes_insert ON public.notes;
CREATE POLICY notes_insert ON public.notes
  FOR INSERT
  TO public
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS folders_insert ON public.notes_folders;
CREATE POLICY folders_insert ON public.notes_folders
  FOR INSERT
  TO public
  WITH CHECK (auth.uid() IS NOT NULL);

-- Also relax SELECT after insert for owner case to ensure RETURNING works
DROP POLICY IF EXISTS notes_select ON public.notes;
CREATE POLICY notes_select ON public.notes
  FOR SELECT
  TO public
  USING (
    auth.uid() IS NOT NULL AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.note_access_level(id, auth.uid()) IS NOT NULL
    )
  );

DROP POLICY IF EXISTS folders_select ON public.notes_folders;
CREATE POLICY folders_select ON public.notes_folders
  FOR SELECT
  TO public
  USING (
    auth.uid() IS NOT NULL AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.folder_access_level(id, auth.uid()) IS NOT NULL
    )
  );

DROP POLICY IF EXISTS notes_update ON public.notes;
CREATE POLICY notes_update ON public.notes
  FOR UPDATE
  TO public
  USING (
    auth.uid() IS NOT NULL AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.note_access_level(id, auth.uid()) = ANY (ARRAY['edit'::note_permission, 'full'::note_permission])
    )
  );

DROP POLICY IF EXISTS folders_update ON public.notes_folders;
CREATE POLICY folders_update ON public.notes_folders
  FOR UPDATE
  TO public
  USING (
    auth.uid() IS NOT NULL AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.folder_access_level(id, auth.uid()) = ANY (ARRAY['edit'::note_permission, 'full'::note_permission])
    )
  );

DROP POLICY IF EXISTS notes_delete ON public.notes;
CREATE POLICY notes_delete ON public.notes
  FOR DELETE
  TO public
  USING (auth.uid() IS NOT NULL AND (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)));

DROP POLICY IF EXISTS folders_delete ON public.notes_folders;
CREATE POLICY folders_delete ON public.notes_folders
  FOR DELETE
  TO public
  USING (auth.uid() IS NOT NULL AND (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)));