-- ============================================================
-- TARGET MANAGEMENT SYSTEM v2
-- Extends user_sales_targets as SSOT, adds achievements snapshot,
-- carry-forward, manual adjustment, deal-count, configurable revenue basis,
-- DB triggers on closures, and nightly recompute RPC.
-- ============================================================

-- 1. Extend user_sales_targets
ALTER TABLE public.user_sales_targets
  ADD COLUMN IF NOT EXISTS revenue_basis TEXT NOT NULL DEFAULT 'eligible'
    CHECK (revenue_basis IN ('eligible', 'closed_won_amount')),
  ADD COLUMN IF NOT EXISTS deal_count_target INTEGER,
  ADD COLUMN IF NOT EXISTS carry_forward_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS carried_forward_amount NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS manual_adjustment NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS manual_adjustment_reason TEXT,
  ADD COLUMN IF NOT EXISTS manual_adjustment_by UUID,
  ADD COLUMN IF NOT EXISTS manual_adjustment_at TIMESTAMPTZ;

-- Allow 'custom' period
ALTER TABLE public.user_sales_targets DROP CONSTRAINT IF EXISTS user_sales_targets_target_period_check;
-- (no existing check, but ensure target_period is text — already is)

-- 2. Achievements snapshot table
CREATE TABLE IF NOT EXISTS public.target_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  target_id UUID NOT NULL REFERENCES public.user_sales_targets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  achieved_revenue NUMERIC NOT NULL DEFAULT 0,
  achieved_deal_count INTEGER NOT NULL DEFAULT 0,
  effective_target NUMERIC NOT NULL DEFAULT 0, -- target + carry_forward + manual_adjustment
  achievement_percent NUMERIC NOT NULL DEFAULT 0,
  remaining_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'on_track', -- on_track | at_risk | exceeded | missed
  last_calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (target_id)
);

CREATE INDEX IF NOT EXISTS idx_target_achievements_user ON public.target_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_target_achievements_tenant ON public.target_achievements(tenant_id);

ALTER TABLE public.target_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ta_select_own_or_admin" ON public.target_achievements;
CREATE POLICY "ta_select_own_or_admin" ON public.target_achievements
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id()
    AND (
      user_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'tenant_admin')
      OR public.has_role(auth.uid(), 'founder')
      OR public.has_role(auth.uid(), 'branch_manager')
    )
  );

DROP POLICY IF EXISTS "ta_admin_write" ON public.target_achievements;
CREATE POLICY "ta_admin_write" ON public.target_achievements
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id()
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin'))
  )
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 3. Recompute function — recalculates one target's achievement
CREATE OR REPLACE FUNCTION public.recompute_target_achievement(_target_id UUID)
RETURNS public.target_achievements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target public.user_sales_targets%ROWTYPE;
  v_revenue NUMERIC := 0;
  v_deal_count INTEGER := 0;
  v_effective NUMERIC;
  v_percent NUMERIC := 0;
  v_remaining NUMERIC := 0;
  v_status TEXT := 'on_track';
  v_row public.target_achievements%ROWTYPE;
BEGIN
  SELECT * INTO v_target FROM public.user_sales_targets WHERE id = _target_id;
  IF NOT FOUND OR NOT v_target.is_active THEN
    DELETE FROM public.target_achievements WHERE target_id = _target_id;
    RETURN NULL;
  END IF;

  -- Revenue based on configured basis
  IF v_target.revenue_basis = 'eligible' THEN
    -- paid in full + sum of received milestones for partial
    SELECT
      COALESCE(SUM(
        CASE
          WHEN c.payment_status = 'paid' THEN c.amount
          WHEN c.payment_status = 'partial' THEN COALESCE((
            SELECT SUM(pm.received_amount)
            FROM public.payment_milestones pm
            WHERE pm.closure_id = c.id
          ), 0)
          ELSE 0
        END
      ), 0),
      COUNT(*) FILTER (WHERE c.payment_status IN ('paid','partial'))
    INTO v_revenue, v_deal_count
    FROM public.closures c
    WHERE c.assigned_to = v_target.user_id
      AND c.tenant_id = v_target.tenant_id
      AND COALESCE(c.is_archived, false) = false
      AND c.created_at::date BETWEEN v_target.target_start_date AND v_target.target_end_date;
  ELSE
    -- closed_won_amount: any non-archived deal counted at full amount
    SELECT COALESCE(SUM(c.amount), 0), COUNT(*)
    INTO v_revenue, v_deal_count
    FROM public.closures c
    WHERE c.assigned_to = v_target.user_id
      AND c.tenant_id = v_target.tenant_id
      AND COALESCE(c.is_archived, false) = false
      AND c.created_at::date BETWEEN v_target.target_start_date AND v_target.target_end_date;
  END IF;

  v_effective := GREATEST(
    COALESCE(v_target.target_amount, 0)
    + COALESCE(v_target.carried_forward_amount, 0)
    + COALESCE(v_target.manual_adjustment, 0),
    0
  );

  IF v_effective > 0 THEN
    v_percent := ROUND((v_revenue / v_effective) * 100, 2);
  END IF;

  v_remaining := GREATEST(v_effective - v_revenue, 0);

  v_status := CASE
    WHEN v_percent >= 100 THEN 'exceeded'
    WHEN v_percent >= 50 THEN 'on_track'
    WHEN CURRENT_DATE > v_target.target_end_date THEN 'missed'
    ELSE 'at_risk'
  END;

  INSERT INTO public.target_achievements (
    tenant_id, target_id, user_id,
    achieved_revenue, achieved_deal_count, effective_target,
    achievement_percent, remaining_amount, status, last_calculated_at
  ) VALUES (
    v_target.tenant_id, v_target.id, v_target.user_id,
    v_revenue, v_deal_count, v_effective,
    v_percent, v_remaining, v_status, now()
  )
  ON CONFLICT (target_id) DO UPDATE
    SET achieved_revenue = EXCLUDED.achieved_revenue,
        achieved_deal_count = EXCLUDED.achieved_deal_count,
        effective_target = EXCLUDED.effective_target,
        achievement_percent = EXCLUDED.achievement_percent,
        remaining_amount = EXCLUDED.remaining_amount,
        status = EXCLUDED.status,
        last_calculated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- 4. Recompute all active targets touching a user/date
CREATE OR REPLACE FUNCTION public.recompute_targets_for_user(_user_id UUID, _on_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_target_id UUID;
BEGIN
  FOR v_target_id IN
    SELECT id FROM public.user_sales_targets
    WHERE user_id = _user_id
      AND is_active = true
      AND _on_date BETWEEN target_start_date AND target_end_date
  LOOP
    PERFORM public.recompute_target_achievement(v_target_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- 5. Trigger on closures: recompute affected user(s) on insert/update/delete
CREATE OR REPLACE FUNCTION public.trg_closures_recompute_targets()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recompute_targets_for_user(OLD.assigned_to, COALESCE(OLD.created_at::date, CURRENT_DATE));
    RETURN OLD;
  END IF;

  PERFORM public.recompute_targets_for_user(NEW.assigned_to, COALESCE(NEW.created_at::date, CURRENT_DATE));

  -- If reassigned, also recompute prior owner
  IF TG_OP = 'UPDATE' AND OLD.assigned_to IS DISTINCT FROM NEW.assigned_to AND OLD.assigned_to IS NOT NULL THEN
    PERFORM public.recompute_targets_for_user(OLD.assigned_to, COALESCE(NEW.created_at::date, CURRENT_DATE));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_closures_target_recompute ON public.closures;
CREATE TRIGGER trg_closures_target_recompute
  AFTER INSERT OR UPDATE OF amount, payment_status, assigned_to, is_archived OR DELETE
  ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_closures_recompute_targets();

-- 6. Trigger on payment_milestones (eligible-basis updates)
CREATE OR REPLACE FUNCTION public.trg_milestones_recompute_targets()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID;
  v_date DATE;
BEGIN
  SELECT assigned_to, created_at::date INTO v_user, v_date
  FROM public.closures
  WHERE id = COALESCE(NEW.closure_id, OLD.closure_id);
  IF v_user IS NOT NULL THEN
    PERFORM public.recompute_targets_for_user(v_user, COALESCE(v_date, CURRENT_DATE));
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_milestones_target_recompute ON public.payment_milestones;
CREATE TRIGGER trg_milestones_target_recompute
  AFTER INSERT OR UPDATE OR DELETE ON public.payment_milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_milestones_recompute_targets();

-- 7. Trigger on user_sales_targets itself: auto-recompute on create/update
CREATE OR REPLACE FUNCTION public.trg_target_self_recompute()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.target_achievements WHERE target_id = OLD.id;
    RETURN OLD;
  END IF;
  PERFORM public.recompute_target_achievement(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_target_self_recompute ON public.user_sales_targets;
CREATE TRIGGER trg_target_self_recompute
  AFTER INSERT OR UPDATE OR DELETE
  ON public.user_sales_targets
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_target_self_recompute();

-- 8. Validation: prevent overlapping active targets of the same type
CREATE OR REPLACE FUNCTION public.validate_target_no_overlap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.is_active AND EXISTS (
    SELECT 1 FROM public.user_sales_targets
    WHERE user_id = NEW.user_id
      AND tenant_id = NEW.tenant_id
      AND target_type = NEW.target_type
      AND is_active = true
      AND id <> NEW.id
      AND daterange(target_start_date, target_end_date, '[]') &&
          daterange(NEW.target_start_date, NEW.target_end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'Overlapping active target exists for this user/type/period';
  END IF;

  IF NEW.target_amount <= 0 THEN
    RAISE EXCEPTION 'Target amount must be greater than zero';
  END IF;

  IF NEW.target_end_date < NEW.target_start_date THEN
    RAISE EXCEPTION 'End date must be on or after start date';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_target_validate ON public.user_sales_targets;
CREATE TRIGGER trg_target_validate
  BEFORE INSERT OR UPDATE ON public.user_sales_targets
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_target_no_overlap();

-- 9. Carry-forward helper (run when admin closes a period)
CREATE OR REPLACE FUNCTION public.apply_carry_forward(_target_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old public.user_sales_targets%ROWTYPE;
  v_ach public.target_achievements%ROWTYPE;
  v_new_id UUID;
  v_new_start DATE;
  v_new_end DATE;
  v_deficit NUMERIC;
BEGIN
  SELECT * INTO v_old FROM public.user_sales_targets WHERE id = _target_id;
  IF NOT FOUND OR NOT v_old.carry_forward_enabled THEN RETURN NULL; END IF;
  SELECT * INTO v_ach FROM public.target_achievements WHERE target_id = _target_id;
  v_deficit := GREATEST(COALESCE(v_ach.effective_target,0) - COALESCE(v_ach.achieved_revenue,0), 0);
  IF v_deficit <= 0 THEN RETURN NULL; END IF;

  -- Compute next period
  CASE v_old.target_period
    WHEN 'monthly' THEN
      v_new_start := (v_old.target_end_date + 1);
      v_new_end := (v_new_start + INTERVAL '1 month' - INTERVAL '1 day')::date;
    WHEN 'quarterly' THEN
      v_new_start := (v_old.target_end_date + 1);
      v_new_end := (v_new_start + INTERVAL '3 months' - INTERVAL '1 day')::date;
    WHEN 'yearly' THEN
      v_new_start := (v_old.target_end_date + 1);
      v_new_end := (v_new_start + INTERVAL '1 year' - INTERVAL '1 day')::date;
    ELSE
      v_new_start := (v_old.target_end_date + 1);
      v_new_end := v_new_start + (v_old.target_end_date - v_old.target_start_date);
  END CASE;

  INSERT INTO public.user_sales_targets (
    tenant_id, user_id, target_period, target_start_date, target_end_date,
    target_amount, target_type, is_active, created_by, notes,
    revenue_basis, deal_count_target, carry_forward_enabled, carried_forward_amount
  ) VALUES (
    v_old.tenant_id, v_old.user_id, v_old.target_period, v_new_start, v_new_end,
    v_old.target_amount, v_old.target_type, true, v_old.created_by,
    'Auto-rolled from previous period', v_old.revenue_basis, v_old.deal_count_target,
    v_old.carry_forward_enabled, v_deficit
  ) RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

-- 10. Backfill achievements for existing targets
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.user_sales_targets WHERE is_active = true LOOP
    PERFORM public.recompute_target_achievement(r.id);
  END LOOP;
END $$;
