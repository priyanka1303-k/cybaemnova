
-- Add module_type and related_record columns to time_entries for cross-module tracking
ALTER TABLE public.time_entries 
  ADD COLUMN IF NOT EXISTS module_type text DEFAULT 'delivery',
  ADD COLUMN IF NOT EXISTS related_record_id uuid,
  ADD COLUMN IF NOT EXISTS related_record_name text,
  ADD COLUMN IF NOT EXISTS department text;

-- Add index for module filtering
CREATE INDEX IF NOT EXISTS idx_time_entries_module_type ON public.time_entries(module_type);
CREATE INDEX IF NOT EXISTS idx_time_entries_department ON public.time_entries(department);

-- Make project_id nullable so entries can be logged against non-project records
ALTER TABLE public.time_entries ALTER COLUMN project_id DROP NOT NULL;
