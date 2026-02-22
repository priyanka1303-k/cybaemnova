-- Add probability percentage column to leads
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS probability integer DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.leads.probability IS 'Win probability percentage (0-100)';