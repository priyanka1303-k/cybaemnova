
CREATE TABLE IF NOT EXISTS public.hr_divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  description TEXT,
  head_employee_id UUID,
  zoho_division_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_divisions TO authenticated;
GRANT ALL ON public.hr_divisions TO service_role;
ALTER TABLE public.hr_divisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view divisions" ON public.hr_divisions FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant manage divisions" ON public.hr_divisions FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_designations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  level INTEGER,
  division_id UUID REFERENCES public.hr_divisions(id) ON DELETE SET NULL,
  zoho_designation_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_designations TO authenticated;
GRANT ALL ON public.hr_designations TO service_role;
ALTER TABLE public.hr_designations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view designations" ON public.hr_designations FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant manage designations" ON public.hr_designations FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_reporting_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  manager_id UUID NOT NULL,
  relationship_type TEXT NOT NULL DEFAULT 'primary',
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_reporting_lines TO authenticated;
GRANT ALL ON public.hr_reporting_lines TO service_role;
ALTER TABLE public.hr_reporting_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view reporting" ON public.hr_reporting_lines FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant manage reporting" ON public.hr_reporting_lines FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_reporting_employee ON public.hr_reporting_lines(employee_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_reporting_manager ON public.hr_reporting_lines(manager_id) WHERE is_active = true;

ALTER TABLE public.departments ADD COLUMN IF NOT EXISTS division_id UUID REFERENCES public.hr_divisions(id) ON DELETE SET NULL;
ALTER TABLE public.departments ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.departments(id) ON DELETE SET NULL;

ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS designation_id UUID REFERENCES public.hr_designations(id) ON DELETE SET NULL;
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS division_id UUID REFERENCES public.hr_divisions(id) ON DELETE SET NULL;
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS reporting_manager_id UUID;
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS lifecycle_stage TEXT DEFAULT 'active';
