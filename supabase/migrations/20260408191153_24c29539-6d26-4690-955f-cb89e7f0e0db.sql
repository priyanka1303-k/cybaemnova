
-- Add raw_data column to prospects for storing original source payload
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS raw_data jsonb DEFAULT NULL;

-- Add email index on prospects
CREATE INDEX IF NOT EXISTS idx_prospects_email ON public.prospects (email) WHERE email IS NOT NULL;

-- Add ai_score index on prospects
CREATE INDEX IF NOT EXISTS idx_prospects_ai_score ON public.prospects (ai_score) WHERE ai_score IS NOT NULL;

-- Add source_type and service_type to leads
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_type text DEFAULT NULL;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS service_type text DEFAULT NULL;
