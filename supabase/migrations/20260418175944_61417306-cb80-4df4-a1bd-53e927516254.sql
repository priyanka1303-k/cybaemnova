-- ============================================================
-- Notes module: comments, versions, mentions
-- ============================================================

-- ----- note_comments ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.note_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  note_id uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  parent_comment_id uuid REFERENCES public.note_comments(id) ON DELETE CASCADE,
  body text NOT NULL,
  mentioned_user_ids uuid[] NOT NULL DEFAULT '{}',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_note_comments_note ON public.note_comments(note_id);
CREATE INDEX IF NOT EXISTS idx_note_comments_creator ON public.note_comments(created_by);
CREATE INDEX IF NOT EXISTS idx_note_comments_tenant ON public.note_comments(tenant_id);

ALTER TABLE public.note_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "comments_select" ON public.note_comments;
CREATE POLICY "comments_select" ON public.note_comments
  FOR SELECT TO authenticated
  USING (note_access_level(note_id, auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "comments_insert" ON public.note_comments;
CREATE POLICY "comments_insert" ON public.note_comments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "comments_update" ON public.note_comments;
CREATE POLICY "comments_update" ON public.note_comments
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid());

DROP POLICY IF EXISTS "comments_delete" ON public.note_comments;
CREATE POLICY "comments_delete" ON public.note_comments
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- ----- note_versions ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.note_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  note_id uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  version_number int NOT NULL,
  title text NOT NULL,
  content text,
  edited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_note_versions_note ON public.note_versions(note_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_note_versions_tenant ON public.note_versions(tenant_id);

ALTER TABLE public.note_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "versions_select" ON public.note_versions;
CREATE POLICY "versions_select" ON public.note_versions
  FOR SELECT TO authenticated
  USING (note_access_level(note_id, auth.uid()) IS NOT NULL);

-- Allow trigger-driven inserts (and admin manual restore writes)
DROP POLICY IF EXISTS "versions_insert" ON public.note_versions;
CREATE POLICY "versions_insert" ON public.note_versions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- ----- note_mentions (notification queue) ------------------------------
CREATE TABLE IF NOT EXISTS public.note_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  note_id uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES public.note_comments(id) ON DELETE CASCADE,
  mentioned_user_id uuid NOT NULL,
  mentioned_by uuid NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_note_mentions_user ON public.note_mentions(mentioned_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_note_mentions_note ON public.note_mentions(note_id);

ALTER TABLE public.note_mentions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mentions_select" ON public.note_mentions;
CREATE POLICY "mentions_select" ON public.note_mentions
  FOR SELECT TO authenticated
  USING (mentioned_user_id = auth.uid() OR mentioned_by = auth.uid());

DROP POLICY IF EXISTS "mentions_insert" ON public.note_mentions;
CREATE POLICY "mentions_insert" ON public.note_mentions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "mentions_update" ON public.note_mentions;
CREATE POLICY "mentions_update" ON public.note_mentions
  FOR UPDATE TO authenticated
  USING (mentioned_user_id = auth.uid());

-- ----- Auto-fill tenant/owner trigger for comments & mentions ----------
CREATE OR REPLACE FUNCTION public.set_note_child_owner_and_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  _uid uuid;
  _tenant uuid;
BEGIN
  _uid := auth.uid();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Set created_by-style fields where applicable
  IF TG_TABLE_NAME = 'note_comments' THEN
    NEW.created_by := _uid;
  ELSIF TG_TABLE_NAME = 'note_mentions' THEN
    NEW.mentioned_by := COALESCE(NEW.mentioned_by, _uid);
  END IF;

  -- Always derive tenant from the parent note for consistency
  IF NEW.tenant_id IS NULL THEN
    SELECT n.tenant_id INTO _tenant FROM public.notes n WHERE n.id = NEW.note_id;
    IF _tenant IS NULL THEN
      RAISE EXCEPTION 'Parent note not found';
    END IF;
    NEW.tenant_id := _tenant;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_note_comments_owner ON public.note_comments;
CREATE TRIGGER trg_note_comments_owner
  BEFORE INSERT ON public.note_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_note_child_owner_and_tenant();

DROP TRIGGER IF EXISTS trg_note_mentions_owner ON public.note_mentions;
CREATE TRIGGER trg_note_mentions_owner
  BEFORE INSERT ON public.note_mentions
  FOR EACH ROW EXECUTE FUNCTION public.set_note_child_owner_and_tenant();

DROP TRIGGER IF EXISTS trg_note_comments_updated_at ON public.note_comments;
CREATE TRIGGER trg_note_comments_updated_at
  BEFORE UPDATE ON public.note_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----- Auto version snapshot on note update ----------------------------
CREATE OR REPLACE FUNCTION public.snapshot_note_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  _next int;
BEGIN
  -- Only snapshot when title or content actually changed
  IF NEW.title IS DISTINCT FROM OLD.title OR NEW.content IS DISTINCT FROM OLD.content THEN
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO _next FROM public.note_versions WHERE note_id = OLD.id;
    INSERT INTO public.note_versions (tenant_id, note_id, version_number, title, content, edited_by)
    VALUES (OLD.tenant_id, OLD.id, _next, OLD.title, OLD.content, OLD.last_edited_by);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notes_snapshot_version ON public.notes;
CREATE TRIGGER trg_notes_snapshot_version
  BEFORE UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.snapshot_note_version();

-- ----- Realtime ---------------------------------------------------------
ALTER TABLE public.notes REPLICA IDENTITY FULL;
ALTER TABLE public.note_comments REPLICA IDENTITY FULL;
ALTER TABLE public.note_mentions REPLICA IDENTITY FULL;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.note_comments;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.note_mentions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- ----- Grants ----------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_comments TO authenticated;
GRANT SELECT, INSERT ON public.note_versions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.note_mentions TO authenticated;