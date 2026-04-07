
-- Add lead_id to field_service_visits
ALTER TABLE public.field_service_visits 
ADD COLUMN IF NOT EXISTS lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL;

-- Create visit_engineer_assignments junction table for multi-engineer support
CREATE TABLE public.visit_engineer_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  engineer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  UNIQUE(visit_id, engineer_id)
);

-- Enable RLS
ALTER TABLE public.visit_engineer_assignments ENABLE ROW LEVEL SECURITY;

-- RLS policies for visit_engineer_assignments
CREATE POLICY "Authenticated users can view visit assignments"
  ON public.visit_engineer_assignments FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert visit assignments"
  ON public.visit_engineer_assignments FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update visit assignments"
  ON public.visit_engineer_assignments FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete visit assignments"
  ON public.visit_engineer_assignments FOR DELETE TO authenticated
  USING (true);

-- Index for fast lookups
CREATE INDEX idx_visit_engineer_assignments_visit_id ON public.visit_engineer_assignments(visit_id);
CREATE INDEX idx_visit_engineer_assignments_engineer_id ON public.visit_engineer_assignments(engineer_id);
CREATE INDEX idx_field_service_visits_lead_id ON public.field_service_visits(lead_id);
