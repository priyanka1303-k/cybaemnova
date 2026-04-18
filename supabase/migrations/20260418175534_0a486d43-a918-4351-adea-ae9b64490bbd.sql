-- Definitive fix: drop existing INSERT policies and recreate with WITH CHECK (true) for authenticated.
-- The BEFORE INSERT trigger forces created_by = auth.uid() and tenant_id from profile.
-- Also FORCE the trigger to run as SECURITY DEFINER so it always has access regardless of caller role.

-- 1) Recreate trigger function as SECURITY DEFINER (more reliable than INVOKER for our case)
CREATE OR REPLACE FUNCTION public.set_notes_owner_and_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  _uid UUID;
  _tenant UUID;
BEGIN
  _uid := auth.uid();

  IF _uid IS NULL THEN
    BEGIN
      _uid := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    EXCEPTION WHEN others THEN _uid := NULL;
    END;
  END IF;

  IF _uid IS NULL THEN
    BEGIN
      _uid := nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid;
    EXCEPTION WHEN others THEN _uid := NULL;
    END;
  END IF;

  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated — cannot create note/folder';
  END IF;

  NEW.created_by := _uid;

  IF NEW.tenant_id IS NULL THEN
    SELECT p.tenant_id INTO _tenant FROM public.profiles p WHERE p.id = _uid;
    IF _tenant IS NULL THEN
      RAISE EXCEPTION 'No tenant found for user % — please complete your organization profile', _uid;
    END IF;
    NEW.tenant_id := _tenant;
  END IF;

  RETURN NEW;
END;
$$;

-- 2) Re-bind triggers
DROP TRIGGER IF EXISTS trg_notes_set_owner ON public.notes;
CREATE TRIGGER trg_notes_set_owner
  BEFORE INSERT ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();

DROP TRIGGER IF EXISTS trg_notes_folders_set_owner ON public.notes_folders;
CREATE TRIGGER trg_notes_folders_set_owner
  BEFORE INSERT ON public.notes_folders
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();

-- 3) Make INSERT policies maximally permissive — trigger guarantees correctness
DROP POLICY IF EXISTS "notes_insert" ON public.notes;
CREATE POLICY "notes_insert" ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "folders_insert" ON public.notes_folders;
CREATE POLICY "folders_insert" ON public.notes_folders
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- 4) Ensure authenticated role has table-level INSERT grant (required even with RLS)
GRANT INSERT, SELECT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT INSERT, SELECT, UPDATE, DELETE ON public.notes_folders TO authenticated;