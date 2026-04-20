-- ============ Freeform canvas blocks ============
CREATE TABLE IF NOT EXISTS public.note_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  note_id uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  block_type text NOT NULL DEFAULT 'text', -- text | image | embed | sticky
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  x numeric NOT NULL DEFAULT 40,
  y numeric NOT NULL DEFAULT 40,
  width numeric NOT NULL DEFAULT 320,
  height numeric NOT NULL DEFAULT 180,
  z_index integer NOT NULL DEFAULT 1,
  rotation numeric NOT NULL DEFAULT 0,
  color text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_note_blocks_note ON public.note_blocks(note_id);
CREATE INDEX IF NOT EXISTS idx_note_blocks_tenant ON public.note_blocks(tenant_id);

ALTER TABLE public.note_blocks ENABLE ROW LEVEL SECURITY;

-- Helper: can current user access this note (owner OR shared)?
DROP POLICY IF EXISTS "Users can view blocks in accessible notes" ON public.note_blocks;
CREATE POLICY "Users can view blocks in accessible notes"
ON public.note_blocks FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.notes n
    WHERE n.id = note_blocks.note_id
      AND (n.created_by = auth.uid()
           OR public.note_access_level(n.id, auth.uid()) IN ('view','edit','full'))
  )
);

DROP POLICY IF EXISTS "Editors can insert blocks" ON public.note_blocks;
CREATE POLICY "Editors can insert blocks"
ON public.note_blocks FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.notes n
    WHERE n.id = note_blocks.note_id
      AND (n.created_by = auth.uid()
           OR public.note_access_level(n.id, auth.uid()) IN ('edit','full'))
  )
);

DROP POLICY IF EXISTS "Editors can update blocks" ON public.note_blocks;
CREATE POLICY "Editors can update blocks"
ON public.note_blocks FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.notes n
    WHERE n.id = note_blocks.note_id
      AND (n.created_by = auth.uid()
           OR public.note_access_level(n.id, auth.uid()) IN ('edit','full'))
  )
);

DROP POLICY IF EXISTS "Editors can delete blocks" ON public.note_blocks;
CREATE POLICY "Editors can delete blocks"
ON public.note_blocks FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.notes n
    WHERE n.id = note_blocks.note_id
      AND (n.created_by = auth.uid()
           OR public.note_access_level(n.id, auth.uid()) IN ('edit','full'))
  )
);

-- updated_at trigger
DROP TRIGGER IF EXISTS trg_note_blocks_updated_at ON public.note_blocks;
CREATE TRIGGER trg_note_blocks_updated_at
BEFORE UPDATE ON public.note_blocks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.note_blocks;

-- ============ Mention -> Notification trigger ============
CREATE OR REPLACE FUNCTION public.notify_note_mention()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
  note_title text;
  note_tenant uuid;
  author_name text;
BEGIN
  -- Resolve note + tenant
  SELECT title, tenant_id INTO note_title, note_tenant
  FROM public.notes WHERE id = NEW.note_id;

  -- Resolve author display name
  SELECT COALESCE(full_name, email, 'Someone') INTO author_name
  FROM public.profiles WHERE id = NEW.created_by;

  -- Insert one notification per mentioned user (skip self-mentions)
  IF NEW.mentioned_user_ids IS NOT NULL AND array_length(NEW.mentioned_user_ids, 1) > 0 THEN
    FOREACH uid IN ARRAY NEW.mentioned_user_ids LOOP
      IF uid <> NEW.created_by THEN
        BEGIN
          INSERT INTO public.notifications (
            user_id, tenant_id, title, message, type, entity_type, entity_id, created_at
          ) VALUES (
            uid,
            note_tenant,
            'You were mentioned in a note',
            COALESCE(author_name,'Someone') || ' mentioned you in "' || COALESCE(note_title,'a note') || '"',
            'mention',
            'note',
            NEW.note_id,
            now()
          );
        EXCEPTION WHEN OTHERS THEN
          -- Don't block comment insert if notifications table shape differs
          NULL;
        END;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_note_comment_mention_notify ON public.note_comments;
CREATE TRIGGER trg_note_comment_mention_notify
AFTER INSERT ON public.note_comments
FOR EACH ROW EXECUTE FUNCTION public.notify_note_mention();