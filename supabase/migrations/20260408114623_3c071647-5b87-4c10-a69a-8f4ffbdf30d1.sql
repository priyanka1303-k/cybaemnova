
-- Sub-deals table
CREATE TABLE public.sub_deals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  parent_deal_id UUID NOT NULL REFERENCES public.closures(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'active',
  description TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-calc mode flag on closures
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS amount_calc_mode TEXT NOT NULL DEFAULT 'manual';

-- Indexes
CREATE INDEX idx_sub_deals_parent ON public.sub_deals(parent_deal_id);
CREATE INDEX idx_sub_deals_tenant ON public.sub_deals(tenant_id);

-- RLS
ALTER TABLE public.sub_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant users can view sub_deals"
  ON public.sub_deals FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.user_roles WHERE user_id = auth.uid()));

CREATE POLICY "Tenant users can insert sub_deals"
  ON public.sub_deals FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.user_roles WHERE user_id = auth.uid()));

CREATE POLICY "Tenant users can update sub_deals"
  ON public.sub_deals FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.user_roles WHERE user_id = auth.uid()));

CREATE POLICY "Tenant users can delete sub_deals"
  ON public.sub_deals FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.user_roles WHERE user_id = auth.uid()));

-- Trigger to auto-update parent deal amount when in auto mode
CREATE OR REPLACE FUNCTION public.sync_parent_deal_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  calc_mode TEXT;
  new_total NUMERIC;
BEGIN
  SELECT amount_calc_mode INTO calc_mode
  FROM closures
  WHERE id = COALESCE(NEW.parent_deal_id, OLD.parent_deal_id);

  IF calc_mode = 'auto' THEN
    SELECT COALESCE(SUM(amount), 0) INTO new_total
    FROM sub_deals
    WHERE parent_deal_id = COALESCE(NEW.parent_deal_id, OLD.parent_deal_id);

    UPDATE closures
    SET amount = new_total, updated_at = now()
    WHERE id = COALESCE(NEW.parent_deal_id, OLD.parent_deal_id);
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_sync_parent_deal_amount
AFTER INSERT OR UPDATE OR DELETE ON public.sub_deals
FOR EACH ROW EXECUTE FUNCTION public.sync_parent_deal_amount();
