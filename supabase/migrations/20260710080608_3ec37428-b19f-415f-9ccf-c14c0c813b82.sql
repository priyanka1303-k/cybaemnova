
-- 1. Table
CREATE TABLE IF NOT EXISTS public.asset_allocation_activity (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  allocation_id uuid NOT NULL REFERENCES public.asset_allocations(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  action text NOT NULL,
  performed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alloc_activity_alloc ON public.asset_allocation_activity(allocation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alloc_activity_asset ON public.asset_allocation_activity(asset_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alloc_activity_tenant ON public.asset_allocation_activity(tenant_id, created_at DESC);

-- 2. Grants
GRANT SELECT, INSERT ON public.asset_allocation_activity TO authenticated;
GRANT ALL ON public.asset_allocation_activity TO service_role;

-- 3. RLS
ALTER TABLE public.asset_allocation_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "alloc_activity_sel" ON public.asset_allocation_activity
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "alloc_activity_ins" ON public.asset_allocation_activity
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- 4. Trigger that auto-logs create + return events
CREATE OR REPLACE FUNCTION public.log_asset_allocation_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.asset_allocation_activity(tenant_id, allocation_id, asset_id, action, performed_by, notes, metadata)
    VALUES (
      NEW.tenant_id, NEW.id, NEW.asset_id, 'allocated', COALESCE(NEW.allocated_by, actor), NEW.notes,
      jsonb_build_object(
        'allocation_type', NEW.allocation_type,
        'allocated_to_employee_id', NEW.allocated_to_employee_id,
        'allocated_to_client_id', NEW.allocated_to_client_id,
        'allocation_date', NEW.allocation_date,
        'expected_return_date', NEW.expected_return_date,
        'condition_at_allocation', NEW.condition_at_allocation
      )
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.is_active = true AND NEW.is_active = false THEN
      INSERT INTO public.asset_allocation_activity(tenant_id, allocation_id, asset_id, action, performed_by, notes, metadata)
      VALUES (
        NEW.tenant_id, NEW.id, NEW.asset_id, 'returned', actor, NEW.notes,
        jsonb_build_object(
          'actual_return_date', NEW.actual_return_date,
          'condition_at_return', NEW.condition_at_return
        )
      );
    ELSIF OLD.is_active <> NEW.is_active
       OR COALESCE(OLD.expected_return_date::text,'') <> COALESCE(NEW.expected_return_date::text,'')
       OR COALESCE(OLD.notes,'') <> COALESCE(NEW.notes,'') THEN
      INSERT INTO public.asset_allocation_activity(tenant_id, allocation_id, asset_id, action, performed_by, notes, metadata)
      VALUES (
        NEW.tenant_id, NEW.id, NEW.asset_id, 'updated', actor, NEW.notes,
        jsonb_build_object(
          'expected_return_date', NEW.expected_return_date,
          'is_active', NEW.is_active
        )
      );
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_asset_allocation_activity ON public.asset_allocations;
CREATE TRIGGER trg_log_asset_allocation_activity
AFTER INSERT OR UPDATE ON public.asset_allocations
FOR EACH ROW EXECUTE FUNCTION public.log_asset_allocation_activity();
