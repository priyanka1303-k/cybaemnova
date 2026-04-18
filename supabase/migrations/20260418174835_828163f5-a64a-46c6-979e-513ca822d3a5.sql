-- Auto-fill created_by + tenant_id on notes/notes_folders inserts to guarantee
-- the row passes RLS WITH CHECK regardless of what the client sends.

CREATE OR REPLACE FUNCTION public.set_notes_owner_and_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant UUID;
BEGIN
  -- Always force created_by to the authenticated user
  IF auth.uid() IS NOT NULL THEN
    NEW.created_by := auth.uid();
  END IF;

  -- Resolve tenant_id from profiles if missing
  IF NEW.tenant_id IS NULL THEN
    SELECT p.tenant_id INTO _tenant FROM public.profiles p WHERE p.id = auth.uid();
    NEW.tenant_id := _tenant;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notes_set_owner ON public.notes;
CREATE TRIGGER trg_notes_set_owner
  BEFORE INSERT ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();

DROP TRIGGER IF EXISTS trg_notes_folders_set_owner ON public.notes_folders;
CREATE TRIGGER trg_notes_folders_set_owner
  BEFORE INSERT ON public.notes_folders
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();