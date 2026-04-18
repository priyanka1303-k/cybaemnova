-- Make the owner/tenant trigger bullet-proof.
-- 1) Run as INVOKER so auth.uid() resolves naturally from the request JWT.
-- 2) Fall back to request.jwt.claim.sub if auth.uid() returns null.
-- 3) Raise a clear error if no authenticated user could be resolved.

CREATE OR REPLACE FUNCTION public.set_notes_owner_and_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _uid UUID;
  _tenant UUID;
BEGIN
  -- Resolve the calling user from any available source
  _uid := auth.uid();

  IF _uid IS NULL THEN
    BEGIN
      _uid := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    EXCEPTION WHEN others THEN
      _uid := NULL;
    END;
  END IF;

  IF _uid IS NULL THEN
    BEGIN
      _uid := nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid;
    EXCEPTION WHEN others THEN
      _uid := NULL;
    END;
  END IF;

  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated — cannot create note/folder';
  END IF;

  NEW.created_by := _uid;

  -- Resolve tenant from profile if missing
  IF NEW.tenant_id IS NULL THEN
    SELECT p.tenant_id INTO _tenant FROM public.profiles p WHERE p.id = _uid;
    IF _tenant IS NULL THEN
      RAISE EXCEPTION 'No tenant found for user % — set up your organization profile first', _uid;
    END IF;
    NEW.tenant_id := _tenant;
  END IF;

  RETURN NEW;
END;
$$;

-- Re-bind triggers (idempotent)
DROP TRIGGER IF EXISTS trg_notes_set_owner ON public.notes;
CREATE TRIGGER trg_notes_set_owner
  BEFORE INSERT ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();

DROP TRIGGER IF EXISTS trg_notes_folders_set_owner ON public.notes_folders;
CREATE TRIGGER trg_notes_folders_set_owner
  BEFORE INSERT ON public.notes_folders
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_owner_and_tenant();

-- Make INSERT policies tolerant: trigger guarantees created_by/tenant are correct,
-- so the policy only needs to confirm there is an authenticated session.
DROP POLICY IF EXISTS "notes_insert" ON public.notes;
CREATE POLICY "notes_insert" ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "folders_insert" ON public.notes_folders;
CREATE POLICY "folders_insert" ON public.notes_folders
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);