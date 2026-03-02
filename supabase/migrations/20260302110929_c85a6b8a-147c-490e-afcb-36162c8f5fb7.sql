
-- Create project_categories master table
CREATE TABLE public.project_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  tenant_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view active categories"
  ON public.project_categories FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage categories"
  ON public.project_categories FOR ALL
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Seed default categories
INSERT INTO public.project_categories (name, slug, display_order) VALUES
  ('Hardware', 'hardware', 1),
  ('Network', 'network', 2),
  ('Software', 'software', 3),
  ('Cloud', 'cloud', 4),
  ('ITSM', 'itsm', 5),
  ('Website Development', 'website-development', 6),
  ('Mobile Application', 'mobile-application', 7),
  ('ERP / CRM', 'erp-crm', 8),
  ('Digital Marketing', 'digital-marketing', 9),
  ('Infrastructure Setup', 'infrastructure-setup', 10),
  ('Maintenance & Support', 'maintenance-support', 11);

-- Add category_id FK to projects table
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.project_categories(id);

-- Add priority column to projects if not exists
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';

-- Index for fast filtering
CREATE INDEX IF NOT EXISTS idx_projects_category_id ON public.projects(category_id);
CREATE INDEX IF NOT EXISTS idx_projects_priority ON public.projects(priority);

-- Trigger for updated_at
CREATE TRIGGER update_project_categories_updated_at
  BEFORE UPDATE ON public.project_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
