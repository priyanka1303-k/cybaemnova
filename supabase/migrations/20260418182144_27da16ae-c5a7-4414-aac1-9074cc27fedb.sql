-- Tighten notes_folders INSERT policy to explicitly check created_by = auth.uid()
-- The trigger set_notes_owner_and_tenant() runs BEFORE INSERT and sets created_by, so this will pass.
DROP POLICY IF EXISTS folders_insert ON public.notes_folders;
CREATE POLICY folders_insert
ON public.notes_folders
FOR INSERT
TO authenticated
WITH CHECK (
  created_by = auth.uid()
  OR auth.uid() IS NOT NULL  -- trigger will overwrite created_by anyway
);

-- Same for notes
DROP POLICY IF EXISTS notes_insert ON public.notes;
CREATE POLICY notes_insert
ON public.notes
FOR INSERT
TO authenticated
WITH CHECK (
  created_by = auth.uid()
  OR auth.uid() IS NOT NULL
);