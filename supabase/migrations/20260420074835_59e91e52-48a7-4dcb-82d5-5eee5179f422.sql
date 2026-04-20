-- =====================================================
-- PHASE 1: Notes hierarchy → Workspace → Section → Page
-- =====================================================

CREATE TABLE IF NOT EXISTS public.note_workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  icon TEXT,
  color TEXT,
  description TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_note_workspaces_tenant ON public.note_workspaces(tenant_id);
CREATE INDEX IF NOT EXISTS idx_note_workspaces_creator ON public.note_workspaces(created_by);

ALTER TABLE public.note_workspaces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspaces_select ON public.note_workspaces;
CREATE POLICY workspaces_select ON public.note_workspaces
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    )
  );

DROP POLICY IF EXISTS workspaces_insert ON public.note_workspaces;
CREATE POLICY workspaces_insert ON public.note_workspaces
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

DROP POLICY IF EXISTS workspaces_update ON public.note_workspaces;
CREATE POLICY workspaces_update ON public.note_workspaces
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS workspaces_delete ON public.note_workspaces;
CREATE POLICY workspaces_delete ON public.note_workspaces
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

DROP TRIGGER IF EXISTS trg_note_workspaces_updated_at ON public.note_workspaces;
CREATE TRIGGER trg_note_workspaces_updated_at
  BEFORE UPDATE ON public.note_workspaces
  FOR EACH ROW EXECUTE FUNCTION public.set_notes_updated_at();

ALTER TABLE public.notes_folders
  ADD COLUMN IF NOT EXISTS workspace_id UUID REFERENCES public.note_workspaces(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_notes_folders_workspace ON public.notes_folders(workspace_id);

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS layout_mode TEXT NOT NULL DEFAULT 'document';

-- Disable owner triggers while we backfill (no auth.uid() available)
ALTER TABLE public.notes_folders DISABLE TRIGGER USER;
ALTER TABLE public.notes DISABLE TRIGGER USER;

DO $$
DECLARE
  t RECORD;
  ws_id UUID;
  general_section_id UUID;
  any_user UUID;
BEGIN
  -- Tenants that already have folders
  FOR t IN SELECT DISTINCT tenant_id FROM public.notes_folders WHERE tenant_id IS NOT NULL
  LOOP
    SELECT created_by INTO any_user FROM public.notes_folders WHERE tenant_id = t.tenant_id AND created_by IS NOT NULL LIMIT 1;
    IF any_user IS NULL THEN
      SELECT id INTO any_user FROM public.profiles WHERE tenant_id = t.tenant_id LIMIT 1;
    END IF;
    IF any_user IS NULL THEN CONTINUE; END IF;

    SELECT id INTO ws_id FROM public.note_workspaces WHERE tenant_id = t.tenant_id ORDER BY created_at LIMIT 1;
    IF ws_id IS NULL THEN
      INSERT INTO public.note_workspaces (tenant_id, name, icon, color, created_by, position)
      VALUES (t.tenant_id, 'My Workspace', 'briefcase', 'hsl(217 91% 60%)', any_user, 0)
      RETURNING id INTO ws_id;
    END IF;

    UPDATE public.notes_folders
    SET workspace_id = ws_id
    WHERE tenant_id = t.tenant_id AND workspace_id IS NULL;
  END LOOP;

  -- Tenants with notes but no folders
  FOR t IN
    SELECT DISTINCT n.tenant_id
    FROM public.notes n
    LEFT JOIN public.note_workspaces w ON w.tenant_id = n.tenant_id
    WHERE w.id IS NULL AND n.tenant_id IS NOT NULL
  LOOP
    SELECT created_by INTO any_user FROM public.notes WHERE tenant_id = t.tenant_id AND created_by IS NOT NULL LIMIT 1;
    IF any_user IS NULL THEN CONTINUE; END IF;

    INSERT INTO public.note_workspaces (tenant_id, name, icon, color, created_by, position)
    VALUES (t.tenant_id, 'My Workspace', 'briefcase', 'hsl(217 91% 60%)', any_user, 0)
    RETURNING id INTO ws_id;

    INSERT INTO public.notes_folders (tenant_id, folder_name, workspace_id, created_by, position)
    VALUES (t.tenant_id, 'General', ws_id, any_user, 0)
    RETURNING id INTO general_section_id;

    UPDATE public.notes
    SET folder_id = general_section_id
    WHERE tenant_id = t.tenant_id AND folder_id IS NULL;
  END LOOP;
END $$;

ALTER TABLE public.notes_folders ENABLE TRIGGER USER;
ALTER TABLE public.notes ENABLE TRIGGER USER;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY workspace_id ORDER BY created_at) - 1 AS rn
  FROM public.notes_folders
  WHERE workspace_id IS NOT NULL
)
UPDATE public.notes_folders f SET position = r.rn FROM ranked r WHERE f.id = r.id;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY folder_id ORDER BY is_pinned DESC, updated_at DESC) - 1 AS rn
  FROM public.notes
)
UPDATE public.notes n SET position = r.rn FROM ranked r WHERE n.id = r.id;

INSERT INTO storage.buckets (id, name, public)
VALUES ('note-attachments', 'note-attachments', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "note_attachments_public_read" ON storage.objects;
CREATE POLICY "note_attachments_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'note-attachments');

DROP POLICY IF EXISTS "note_attachments_authenticated_insert" ON storage.objects;
CREATE POLICY "note_attachments_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'note-attachments' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "note_attachments_owner_update" ON storage.objects;
CREATE POLICY "note_attachments_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'note-attachments' AND owner = auth.uid());

DROP POLICY IF EXISTS "note_attachments_owner_delete" ON storage.objects;
CREATE POLICY "note_attachments_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'note-attachments' AND owner = auth.uid());