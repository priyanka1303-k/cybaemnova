-- Add new source values to the prospect_source enum
ALTER TYPE prospect_source ADD VALUE IF NOT EXISTS 'ai_auto_discovery';
ALTER TYPE prospect_source ADD VALUE IF NOT EXISTS 'chrome_extension';
ALTER TYPE prospect_source ADD VALUE IF NOT EXISTS 'csv_upload';

-- Make call_list_id nullable so AI-discovered prospects don't need a call list
ALTER TABLE public.prospects ALTER COLUMN call_list_id DROP NOT NULL;

-- Drop the existing FK constraint and re-add with ON DELETE SET NULL
ALTER TABLE public.prospects DROP CONSTRAINT IF EXISTS prospects_call_list_id_fkey;
ALTER TABLE public.prospects ADD CONSTRAINT prospects_call_list_id_fkey 
  FOREIGN KEY (call_list_id) REFERENCES call_lists(id) ON DELETE SET NULL;