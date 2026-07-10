
-- 1. Non-negative quantity enforcement (trigger, not CHECK, per governance)
CREATE OR REPLACE FUNCTION public.enforce_inventory_non_negative()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quantity IS NULL OR NEW.quantity < 0 THEN
    RAISE EXCEPTION 'Inventory quantity cannot be negative (attempted: %)', NEW.quantity
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_inventory_non_negative ON public.procurement_inventory;
CREATE TRIGGER trg_inventory_non_negative
BEFORE INSERT OR UPDATE ON public.procurement_inventory
FOR EACH ROW EXECUTE FUNCTION public.enforce_inventory_non_negative();

-- 2. Manager-only write RLS (view remains tenant-wide)
DROP POLICY IF EXISTS "Tenant isolation for procurement_inventory" ON public.procurement_inventory;

CREATE POLICY "Tenant members can view inventory"
ON public.procurement_inventory
FOR SELECT
TO authenticated
USING (tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Managers can insert inventory"
ON public.procurement_inventory
FOR INSERT
TO authenticated
WITH CHECK (
  tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid())
  AND public.is_manager_role(auth.uid())
);

CREATE POLICY "Managers can update inventory"
ON public.procurement_inventory
FOR UPDATE
TO authenticated
USING (
  tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid())
  AND public.is_manager_role(auth.uid())
)
WITH CHECK (
  tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid())
  AND public.is_manager_role(auth.uid())
);

CREATE POLICY "Managers can delete inventory"
ON public.procurement_inventory
FOR DELETE
TO authenticated
USING (
  tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid())
  AND public.is_manager_role(auth.uid())
);

-- 3. Activity history table
CREATE TABLE public.procurement_inventory_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  inventory_id UUID NOT NULL REFERENCES public.procurement_inventory(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created','updated','stock_in','stock_out','deleted','status_changed')),
  quantity_before NUMERIC,
  quantity_after NUMERIC,
  delta NUMERIC,
  performed_by UUID REFERENCES public.profiles(id),
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_pinv_activity_inv ON public.procurement_inventory_activity(inventory_id, created_at DESC);
CREATE INDEX idx_pinv_activity_tenant ON public.procurement_inventory_activity(tenant_id);

GRANT SELECT, INSERT ON public.procurement_inventory_activity TO authenticated;
GRANT ALL ON public.procurement_inventory_activity TO service_role;

ALTER TABLE public.procurement_inventory_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view inventory activity"
ON public.procurement_inventory_activity
FOR SELECT TO authenticated
USING (tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "System/managers can insert inventory activity"
ON public.procurement_inventory_activity
FOR INSERT TO authenticated
WITH CHECK (tenant_id IN (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- 4. Auto-log activity trigger
CREATE OR REPLACE FUNCTION public.log_procurement_inventory_activity()
RETURNS TRIGGER AS $$
DECLARE
  v_action TEXT;
  v_delta NUMERIC;
  v_notes TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.procurement_inventory_activity
      (tenant_id, inventory_id, action, quantity_before, quantity_after, delta, performed_by, notes, metadata)
    VALUES
      (NEW.tenant_id, NEW.id, 'created', 0, NEW.quantity, NEW.quantity,
       COALESCE(NEW.created_by, auth.uid()),
       'Item created: ' || NEW.item_name,
       jsonb_build_object('category', NEW.category, 'unit', NEW.unit, 'status', NEW.status));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_delta := COALESCE(NEW.quantity, 0) - COALESCE(OLD.quantity, 0);
    IF v_delta > 0 THEN
      v_action := 'stock_in';
      v_notes := 'Stock in: +' || v_delta || ' ' || NEW.unit;
    ELSIF v_delta < 0 THEN
      v_action := 'stock_out';
      v_notes := 'Stock out: ' || v_delta || ' ' || NEW.unit;
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
      v_action := 'status_changed';
      v_notes := 'Status: ' || OLD.status || ' → ' || NEW.status;
    ELSE
      v_action := 'updated';
      v_notes := 'Item updated';
    END IF;
    INSERT INTO public.procurement_inventory_activity
      (tenant_id, inventory_id, action, quantity_before, quantity_after, delta, performed_by, notes, metadata)
    VALUES
      (NEW.tenant_id, NEW.id, v_action, OLD.quantity, NEW.quantity, v_delta,
       auth.uid(), v_notes,
       jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.procurement_inventory_activity
      (tenant_id, inventory_id, action, quantity_before, quantity_after, delta, performed_by, notes, metadata)
    VALUES
      (OLD.tenant_id, OLD.id, 'deleted', OLD.quantity, 0, -OLD.quantity,
       auth.uid(), 'Item deleted: ' || OLD.item_name,
       jsonb_build_object('category', OLD.category));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_log_inventory_activity ON public.procurement_inventory;
CREATE TRIGGER trg_log_inventory_activity
AFTER INSERT OR UPDATE OR DELETE ON public.procurement_inventory
FOR EACH ROW EXECUTE FUNCTION public.log_procurement_inventory_activity();
