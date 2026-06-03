-- Lifecycle events log
CREATE TABLE public.hr_lifecycle_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  reason TEXT,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  metadata JSONB DEFAULT '{}'::jsonb,
  zoho_sync_status TEXT DEFAULT 'pending',
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_lifecycle_events TO authenticated;
GRANT ALL ON public.hr_lifecycle_events TO service_role;
ALTER TABLE public.hr_lifecycle_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant access lifecycle events" ON public.hr_lifecycle_events
  FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE INDEX idx_hr_lifecycle_events_emp ON public.hr_lifecycle_events(employee_id, effective_date DESC);

-- Sync settings (one row per tenant)
CREATE TABLE public.zoho_sync_settings (
  tenant_id UUID PRIMARY KEY,
  sync_mode TEXT NOT NULL DEFAULT 'manual', -- manual | scheduled | realtime
  schedule_cron TEXT,
  conflict_policy TEXT NOT NULL DEFAULT 'admin_review', -- nova_wins | zoho_wins | admin_review
  auto_push_lifecycle BOOLEAN NOT NULL DEFAULT false,
  enabled_entities JSONB DEFAULT '["employees","attendance","leave","holidays","shifts"]'::jsonb,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.zoho_sync_settings TO authenticated;
GRANT ALL ON public.zoho_sync_settings TO service_role;
ALTER TABLE public.zoho_sync_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant access zoho sync settings" ON public.zoho_sync_settings
  FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Trigger: when hr_employees.lifecycle_stage changes, log an event
CREATE OR REPLACE FUNCTION public.log_hr_lifecycle_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.lifecycle_stage IS DISTINCT FROM OLD.lifecycle_stage THEN
    INSERT INTO public.hr_lifecycle_events (tenant_id, employee_id, from_stage, to_stage, effective_date)
    VALUES (NEW.tenant_id, NEW.id, OLD.lifecycle_stage, NEW.lifecycle_stage, CURRENT_DATE);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_hr_lifecycle_change ON public.hr_employees;
CREATE TRIGGER trg_hr_lifecycle_change
  AFTER UPDATE OF lifecycle_stage ON public.hr_employees
  FOR EACH ROW EXECUTE FUNCTION public.log_hr_lifecycle_change();