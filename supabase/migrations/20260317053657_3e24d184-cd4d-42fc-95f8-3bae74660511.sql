
-- 1. Incentive Wallet: Aggregated per-user earnings summary
CREATE TABLE public.incentive_wallet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  total_earned NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_pending NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_approved NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_paid NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_deductions NUMERIC(14,2) NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);

ALTER TABLE public.incentive_wallet ENABLE ROW LEVEL SECURITY;

CREATE POLICY "incentive_wallet_select" ON public.incentive_wallet
  FOR SELECT TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "incentive_wallet_insert" ON public.incentive_wallet
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY "incentive_wallet_update" ON public.incentive_wallet
  FOR UPDATE TO authenticated USING (tenant_id = get_current_tenant_id());

-- 2. Incentive Distribution: Multi-level role-based split per deal
CREATE TABLE public.incentive_distribution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  closure_id UUID REFERENCES public.closures(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  role_level TEXT NOT NULL DEFAULT 'executive',
  split_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  deal_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  attributed_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  incentive_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'calculated',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.incentive_distribution ENABLE ROW LEVEL SECURITY;

CREATE POLICY "incentive_distribution_select" ON public.incentive_distribution
  FOR SELECT TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "incentive_distribution_insert" ON public.incentive_distribution
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY "incentive_distribution_update" ON public.incentive_distribution
  FOR UPDATE TO authenticated USING (tenant_id = get_current_tenant_id());

-- 3. Incentive Penalties table
CREATE TABLE public.incentive_penalties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  penalty_type TEXT NOT NULL DEFAULT 'sla_breach',
  penalty_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  reason TEXT,
  reference_id UUID,
  reference_type TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  is_reversed BOOLEAN NOT NULL DEFAULT false,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.incentive_penalties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "incentive_penalties_select" ON public.incentive_penalties
  FOR SELECT TO authenticated USING (tenant_id = get_current_tenant_id());

CREATE POLICY "incentive_penalties_insert" ON public.incentive_penalties
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_current_tenant_id());

-- 4. Function to sync wallet from tracking records
CREATE OR REPLACE FUNCTION public.sync_incentive_wallet()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_earned NUMERIC;
  v_pending NUMERIC;
  v_approved NUMERIC;
  v_paid NUMERIC;
  v_deductions NUMERIC;
BEGIN
  SELECT
    COALESCE(SUM(calculated_incentive), 0),
    COALESCE(SUM(CASE WHEN incentive_status = 'unlocked' THEN calculated_incentive ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN incentive_status = 'approved' THEN calculated_incentive ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN incentive_status = 'paid' THEN calculated_incentive ELSE 0 END), 0)
  INTO v_earned, v_pending, v_approved, v_paid
  FROM user_incentive_tracking
  WHERE user_id = NEW.user_id AND tenant_id = NEW.tenant_id;

  SELECT COALESCE(SUM(penalty_amount), 0) INTO v_deductions
  FROM incentive_penalties
  WHERE user_id = NEW.user_id AND tenant_id = NEW.tenant_id AND is_reversed = false;

  INSERT INTO incentive_wallet (tenant_id, user_id, total_earned, total_pending, total_approved, total_paid, total_deductions, last_updated)
  VALUES (NEW.tenant_id, NEW.user_id, v_earned, v_pending, v_approved, v_paid, v_deductions, now())
  ON CONFLICT (tenant_id, user_id)
  DO UPDATE SET
    total_earned = EXCLUDED.total_earned,
    total_pending = EXCLUDED.total_pending,
    total_approved = EXCLUDED.total_approved,
    total_paid = EXCLUDED.total_paid,
    total_deductions = EXCLUDED.total_deductions,
    last_updated = now();

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_sync_wallet_on_tracking
  AFTER INSERT OR UPDATE ON public.user_incentive_tracking
  FOR EACH ROW
  EXECUTE FUNCTION sync_incentive_wallet();

-- 5. Add is_locked column to incentive_calculations for record locking
ALTER TABLE public.incentive_calculations ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;

-- 6. Trigger to lock record after approval
CREATE OR REPLACE FUNCTION public.lock_approved_incentive()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('admin_approved', 'paid') AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    NEW.is_locked := true;
  END IF;
  IF OLD.is_locked = true AND NEW.status NOT IN ('paid') THEN
    IF OLD.status = 'paid' THEN
      RAISE EXCEPTION 'Cannot modify a paid incentive record';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_lock_approved_incentive
  BEFORE UPDATE ON public.incentive_calculations
  FOR EACH ROW
  EXECUTE FUNCTION lock_approved_incentive();
