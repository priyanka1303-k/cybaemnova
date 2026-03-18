
-- Add soft-delete columns to marketing_leads
ALTER TABLE public.marketing_leads
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid;

-- Index for efficient filtering
CREATE INDEX IF NOT EXISTS idx_marketing_leads_is_deleted ON public.marketing_leads(is_deleted);
