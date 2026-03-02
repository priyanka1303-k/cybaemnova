-- Add project_category to classify projects as Website, Product, etc.
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS project_category text DEFAULT 'general';

-- Add index for filtering
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects(project_category);
