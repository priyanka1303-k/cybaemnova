
-- =====================================================
-- NOTES MODULE
-- =====================================================

-- Permission enum
DO $$ BEGIN
  CREATE TYPE public.note_permission AS ENUM ('view', 'edit', 'full');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =====================================================
-- FOLDERS
-- =====================================================
CREATE TABLE IF NOT EXISTS public.notes_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  folder_name TEXT NOT NULL,
  description TEXT,
  parent_folder_id UUID REFERENCES public.notes_folders(id) ON DELETE CASCADE,
  is_shared BOOLEAN NOT NULL DEFAULT false,
  color TEXT,
  icon TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_folders_tenant ON public.notes_folders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notes_folders_creator ON public.notes_folders(created_by);
CREATE INDEX IF NOT EXISTS idx_notes_folders_parent ON public.notes_folders(parent_folder_id);

-- =====================================================
-- NOTES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  folder_id UUID REFERENCES public.notes_folders(id) ON DELETE SET NULL,
  is_shared BOOLEAN NOT NULL DEFAULT false,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_favorite BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  entity_type TEXT,
  entity_id UUID,
  created_by UUID NOT NULL,
  last_edited_by UUID,
  last_edited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_tenant ON public.notes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notes_creator ON public.notes(created_by);
CREATE INDEX IF NOT EXISTS idx_notes_folder ON public.notes(folder_id);
CREATE INDEX IF NOT EXISTS idx_notes_entity ON public.notes(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_notes_tags ON public.notes USING GIN(tags);

-- =====================================================
-- NOTE SHARES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.note_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  shared_with_user_id UUID,
  shared_with_role TEXT,
  permission public.note_permission NOT NULL DEFAULT 'view',
  shared_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT note_shares_target_chk CHECK (shared_with_user_id IS NOT NULL OR shared_with_role IS NOT NULL),
  CONSTRAINT note_shares_unique_user UNIQUE (note_id, shared_with_user_id),
  CONSTRAINT note_shares_unique_role UNIQUE (note_id, shared_with_role)
);

CREATE INDEX IF NOT EXISTS idx_note_shares_note ON public.note_shares(note_id);
CREATE INDEX IF NOT EXISTS idx_note_shares_user ON public.note_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_note_shares_role ON public.note_shares(shared_with_role);

-- =====================================================
-- FOLDER SHARES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.folder_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  folder_id UUID NOT NULL REFERENCES public.notes_folders(id) ON DELETE CASCADE,
  shared_with_user_id UUID,
  shared_with_role TEXT,
  permission public.note_permission NOT NULL DEFAULT 'view',
  shared_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT folder_shares_target_chk CHECK (shared_with_user_id IS NOT NULL OR shared_with_role IS NOT NULL),
  CONSTRAINT folder_shares_unique_user UNIQUE (folder_id, shared_with_user_id),
  CONSTRAINT folder_shares_unique_role UNIQUE (folder_id, shared_with_role)
);

CREATE INDEX IF NOT EXISTS idx_folder_shares_folder ON public.folder_shares(folder_id);
CREATE INDEX IF NOT EXISTS idx_folder_shares_user ON public.folder_shares(shared_with_user_id);

-- =====================================================
-- HELPER FUNCTIONS (SECURITY DEFINER, no recursion)
-- =====================================================

-- Get current user's role keys (text array) for share-by-role checks
CREATE OR REPLACE FUNCTION public.user_role_keys(_user_id UUID)
RETURNS TEXT[]
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    ARRAY(
      SELECT role::text FROM public.user_roles WHERE user_id = _user_id
      UNION
      SELECT cr.role_key FROM public.user_secondary_roles usr
        JOIN public.custom_roles cr ON cr.id = usr.role_id
        WHERE usr.user_id = _user_id
    ),
    '{}'::text[]
  );
$$;

-- Can the user access a note? Returns 'view'/'edit'/'full' or NULL
CREATE OR REPLACE FUNCTION public.note_access_level(_note_id UUID, _user_id UUID)
RETURNS public.note_permission
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH note_row AS (
    SELECT n.id, n.created_by, n.folder_id, n.tenant_id FROM public.notes n WHERE n.id = _note_id
  ),
  is_owner AS (
    SELECT 'full'::public.note_permission AS perm FROM note_row WHERE created_by = _user_id
  ),
  is_admin AS (
    SELECT 'full'::public.note_permission AS perm
    FROM note_row, public.user_roles ur
    WHERE ur.user_id = _user_id AND ur.role = 'admin'::app_role
  ),
  direct_share AS (
    SELECT ns.permission AS perm
    FROM public.note_shares ns
    WHERE ns.note_id = _note_id
      AND (ns.shared_with_user_id = _user_id
           OR ns.shared_with_role = ANY(public.user_role_keys(_user_id)))
  ),
  folder_share AS (
    SELECT fs.permission AS perm
    FROM note_row nr
    JOIN public.folder_shares fs ON fs.folder_id = nr.folder_id
    WHERE (fs.shared_with_user_id = _user_id
           OR fs.shared_with_role = ANY(public.user_role_keys(_user_id)))
  )
  SELECT perm FROM (
    SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END AS rank
    FROM is_owner
    UNION ALL SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END FROM is_admin
    UNION ALL SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END FROM direct_share
    UNION ALL SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END FROM folder_share
  ) all_access
  ORDER BY rank DESC NULLS LAST
  LIMIT 1;
$$;

-- Can the user access a folder? Returns permission or NULL
CREATE OR REPLACE FUNCTION public.folder_access_level(_folder_id UUID, _user_id UUID)
RETURNS public.note_permission
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH folder_row AS (
    SELECT id, created_by, tenant_id FROM public.notes_folders WHERE id = _folder_id
  ),
  is_owner AS (
    SELECT 'full'::public.note_permission AS perm FROM folder_row WHERE created_by = _user_id
  ),
  is_admin AS (
    SELECT 'full'::public.note_permission AS perm
    FROM folder_row, public.user_roles ur
    WHERE ur.user_id = _user_id AND ur.role = 'admin'::app_role
  ),
  direct_share AS (
    SELECT fs.permission AS perm
    FROM public.folder_shares fs
    WHERE fs.folder_id = _folder_id
      AND (fs.shared_with_user_id = _user_id
           OR fs.shared_with_role = ANY(public.user_role_keys(_user_id)))
  )
  SELECT perm FROM (
    SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END AS rank FROM is_owner
    UNION ALL SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END FROM is_admin
    UNION ALL SELECT perm, CASE perm WHEN 'full' THEN 3 WHEN 'edit' THEN 2 WHEN 'view' THEN 1 END FROM direct_share
  ) all_access
  ORDER BY rank DESC NULLS LAST
  LIMIT 1;
$$;

-- =====================================================
-- TIMESTAMP TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION public.set_notes_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notes_updated_at ON public.notes;
CREATE TRIGGER trg_notes_updated_at BEFORE UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_updated_at();

DROP TRIGGER IF EXISTS trg_notes_folders_updated_at ON public.notes_folders;
CREATE TRIGGER trg_notes_folders_updated_at BEFORE UPDATE ON public.notes_folders
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_updated_at();

-- =====================================================
-- ENABLE RLS
-- =====================================================
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folder_shares ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLICIES: notes
-- =====================================================
DROP POLICY IF EXISTS "notes_select" ON public.notes;
CREATE POLICY "notes_select" ON public.notes
  FOR SELECT TO authenticated
  USING (public.note_access_level(id, auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "notes_insert" ON public.notes;
CREATE POLICY "notes_insert" ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "notes_update" ON public.notes;
CREATE POLICY "notes_update" ON public.notes
  FOR UPDATE TO authenticated
  USING (public.note_access_level(id, auth.uid()) IN ('edit', 'full'));

DROP POLICY IF EXISTS "notes_delete" ON public.notes;
CREATE POLICY "notes_delete" ON public.notes
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

-- =====================================================
-- POLICIES: notes_folders
-- =====================================================
DROP POLICY IF EXISTS "folders_select" ON public.notes_folders;
CREATE POLICY "folders_select" ON public.notes_folders
  FOR SELECT TO authenticated
  USING (public.folder_access_level(id, auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "folders_insert" ON public.notes_folders;
CREATE POLICY "folders_insert" ON public.notes_folders
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "folders_update" ON public.notes_folders;
CREATE POLICY "folders_update" ON public.notes_folders
  FOR UPDATE TO authenticated
  USING (public.folder_access_level(id, auth.uid()) IN ('edit', 'full'));

DROP POLICY IF EXISTS "folders_delete" ON public.notes_folders;
CREATE POLICY "folders_delete" ON public.notes_folders
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

-- =====================================================
-- POLICIES: note_shares
-- =====================================================
DROP POLICY IF EXISTS "note_shares_select" ON public.note_shares;
CREATE POLICY "note_shares_select" ON public.note_shares
  FOR SELECT TO authenticated
  USING (
    shared_by = auth.uid()
    OR shared_with_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.notes n WHERE n.id = note_id AND n.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

DROP POLICY IF EXISTS "note_shares_insert" ON public.note_shares;
CREATE POLICY "note_shares_insert" ON public.note_shares
  FOR INSERT TO authenticated
  WITH CHECK (
    shared_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.notes n WHERE n.id = note_id AND (n.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)))
  );

DROP POLICY IF EXISTS "note_shares_delete" ON public.note_shares;
CREATE POLICY "note_shares_delete" ON public.note_shares
  FOR DELETE TO authenticated
  USING (
    shared_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.notes n WHERE n.id = note_id AND n.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

-- =====================================================
-- POLICIES: folder_shares
-- =====================================================
DROP POLICY IF EXISTS "folder_shares_select" ON public.folder_shares;
CREATE POLICY "folder_shares_select" ON public.folder_shares
  FOR SELECT TO authenticated
  USING (
    shared_by = auth.uid()
    OR shared_with_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.notes_folders f WHERE f.id = folder_id AND f.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

DROP POLICY IF EXISTS "folder_shares_insert" ON public.folder_shares;
CREATE POLICY "folder_shares_insert" ON public.folder_shares
  FOR INSERT TO authenticated
  WITH CHECK (
    shared_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.notes_folders f WHERE f.id = folder_id AND (f.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)))
  );

DROP POLICY IF EXISTS "folder_shares_delete" ON public.folder_shares;
CREATE POLICY "folder_shares_delete" ON public.folder_shares
  FOR DELETE TO authenticated
  USING (
    shared_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.notes_folders f WHERE f.id = folder_id AND f.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notes_folders;
