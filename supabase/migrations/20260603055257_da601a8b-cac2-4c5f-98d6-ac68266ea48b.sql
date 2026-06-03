
-- Phase 1: Mapping engine + sync foundation

-- 1. Extend hr_employees
ALTER TABLE public.hr_employees
  ADD COLUMN IF NOT EXISTS pan TEXT,
  ADD COLUMN IF NOT EXISTS aadhaar TEXT,
  ADD COLUMN IF NOT EXISTS official_email TEXT,
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'nova';

-- 2. Mapping table (one row per unmatched Zoho record awaiting decision OR completed map)
CREATE TABLE IF NOT EXISTS public.zoho_employee_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  connection_id UUID REFERENCES public.zoho_people_connections(id) ON DELETE CASCADE,
  zoho_employee_id TEXT NOT NULL,
  zoho_record JSONB NOT NULL DEFAULT '{}'::jsonb,
  zoho_employee_code TEXT,
  zoho_full_name TEXT,
  zoho_email TEXT,
  zoho_phone TEXT,
  nova_employee_id UUID REFERENCES public.hr_employees(id) ON DELETE SET NULL,
  suggested_employee_id UUID REFERENCES public.hr_employees(id) ON DELETE SET NULL,
  match_method TEXT,
  confidence NUMERIC(4,3),
  status TEXT NOT NULL DEFAULT 'pending',
  mapped_by UUID,
  mapped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, zoho_employee_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.zoho_employee_mappings TO authenticated;
GRANT ALL ON public.zoho_employee_mappings TO service_role;

ALTER TABLE public.zoho_employee_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "zem_select" ON public.zoho_employee_mappings FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zem_insert" ON public.zoho_employee_mappings FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zem_update" ON public.zoho_employee_mappings FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zem_delete" ON public.zoho_employee_mappings FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())
    AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'tenant_admin'::app_role)));

CREATE INDEX IF NOT EXISTS idx_zem_tenant_status ON public.zoho_employee_mappings(tenant_id, status);

-- 3. Sync conflicts
CREATE TABLE IF NOT EXISTS public.zoho_sync_conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  connection_id UUID REFERENCES public.zoho_people_connections(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  zoho_employee_id TEXT,
  field_name TEXT NOT NULL,
  nova_value TEXT,
  zoho_value TEXT,
  resolution TEXT,
  resolved_by UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.zoho_sync_conflicts TO authenticated;
GRANT ALL ON public.zoho_sync_conflicts TO service_role;

ALTER TABLE public.zoho_sync_conflicts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "zsc_select" ON public.zoho_sync_conflicts FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zsc_insert" ON public.zoho_sync_conflicts FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zsc_update" ON public.zoho_sync_conflicts FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "zsc_delete" ON public.zoho_sync_conflicts FOR DELETE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())
    AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'tenant_admin'::app_role)));

CREATE INDEX IF NOT EXISTS idx_zsc_tenant ON public.zoho_sync_conflicts(tenant_id, resolved_at);
