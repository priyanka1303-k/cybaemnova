
-- Add client_id and client_name fields to job_openings for client-based hiring
ALTER TABLE public.job_openings ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;
ALTER TABLE public.job_openings ADD COLUMN IF NOT EXISTS client_name TEXT;

-- Create index for client-based filtering
CREATE INDEX IF NOT EXISTS idx_job_openings_client_id ON public.job_openings(client_id);
CREATE INDEX IF NOT EXISTS idx_job_openings_client_name ON public.job_openings(client_name);
