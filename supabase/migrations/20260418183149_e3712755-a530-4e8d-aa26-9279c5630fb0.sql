-- Simplify INSERT policies: trigger enforces created_by/tenant_id, so WITH CHECK only needs to allow authenticated role
DROP POLICY IF EXISTS folders_insert ON public.notes_folders;
CREATE POLICY folders_insert ON public.notes_folders
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS notes_insert ON public.notes;
CREATE POLICY notes_insert ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (true);