ALTER TABLE public.data_capture_uploads
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS archived_at timestamp with time zone;

CREATE INDEX IF NOT EXISTS idx_dcu_archived ON public.data_capture_uploads(is_archived);