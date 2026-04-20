
-- 1. Extend payout status enum
ALTER TYPE incentive_payout_status ADD VALUE IF NOT EXISTS 'draft';
ALTER TYPE incentive_payout_status ADD VALUE IF NOT EXISTS 'pending_manager';
ALTER TYPE incentive_payout_status ADD VALUE IF NOT EXISTS 'pending_admin';
ALTER TYPE incentive_payout_status ADD VALUE IF NOT EXISTS 'rejected';

-- 2. Extend period_incentive_records
ALTER TABLE public.period_incentive_records
  ADD COLUMN IF NOT EXISTS manager_reviewed_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS manager_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS manager_notes text,
  ADD COLUMN IF NOT EXISTS admin_reviewed_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS admin_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS deductions numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deal_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS final_amount numeric(14,2);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pir_unique_period
  ON public.period_incentive_records (tenant_id, user_id, period_type, period_start);

-- 3. Recalculate function
CREATE OR REPLACE FUNCTION public.recalculate_period_incentives(
  _tenant_id uuid,
  _user_id uuid,
  _period_type incentive_period_type,
  _period_start date,
  _period_end date
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_revenue numeric := 0;
  v_target numeric := 0;
  v_achievement numeric := 0;
  v_rule public.period_incentive_rules%ROWTYPE;
  v_slab jsonb;
  v_slab_label text := NULL;
  v_pct numeric := 0;
  v_fixed numeric := 0;
  v_amount numeric := 0;
  v_deal_ids uuid[];
  v_record_id uuid;
  v_existing public.period_incentive_records%ROWTYPE;
BEGIN
  -- Closed-won = closures.payment_status='paid' (full closures only, not archived/deleted)
  SELECT COALESCE(SUM(amount),0), COALESCE(array_agg(id), '{}'::uuid[])
  INTO v_total_revenue, v_deal_ids
  FROM public.closures
  WHERE tenant_id = _tenant_id
    AND assigned_to = _user_id
    AND payment_status = 'paid'
    AND COALESCE(is_archived,false) = false
    AND deleted_at IS NULL
    AND updated_at::date BETWEEN _period_start AND _period_end;

  -- Target lookup
  SELECT COALESCE(SUM(target_amount),0) INTO v_target
  FROM public.user_sales_targets
  WHERE tenant_id = _tenant_id
    AND user_id = _user_id
    AND target_period = _period_type::text
    AND is_active = true
    AND _period_start >= target_start_date
    AND _period_end <= target_end_date;

  IF v_target IS NULL OR v_target = 0 THEN
    -- Fallback to monthly sales_targets if no user_sales_targets entry
    IF _period_type = 'monthly' THEN
      SELECT COALESCE(SUM(target_amount),0) INTO v_target
      FROM public.sales_targets
      WHERE tenant_id = _tenant_id
        AND user_id = _user_id
        AND month BETWEEN _period_start AND _period_end;
    END IF;
  END IF;

  v_achievement := CASE WHEN v_target > 0 THEN (v_total_revenue / v_target) * 100 ELSE 0 END;

  -- Active rule for this period
  SELECT * INTO v_rule
  FROM public.period_incentive_rules
  WHERE tenant_id = _tenant_id
    AND period_type = _period_type
    AND is_active = true
  ORDER BY updated_at DESC
  LIMIT 1;

  IF v_rule.id IS NOT NULL THEN
    FOR v_slab IN SELECT * FROM jsonb_array_elements(v_rule.slabs)
    LOOP
      IF v_achievement >= COALESCE((v_slab->>'min')::numeric, 0)
         AND (v_slab->>'max' IS NULL OR v_slab->>'max' = '' OR v_achievement <= (v_slab->>'max')::numeric)
      THEN
        v_slab_label := COALESCE(v_slab->>'label', '');
        v_pct := COALESCE((v_slab->>'percentage')::numeric, 0);
        v_fixed := COALESCE((v_slab->>'fixed')::numeric, 0);
        EXIT;
      END IF;
    END LOOP;
    v_amount := (v_total_revenue * v_pct / 100.0) + v_fixed;
  END IF;

  -- Upsert into period_incentive_records (preserve approval status if not draft)
  SELECT * INTO v_existing
  FROM public.period_incentive_records
  WHERE tenant_id = _tenant_id
    AND user_id = _user_id
    AND period_type = _period_type
    AND period_start = _period_start;

  IF v_existing.id IS NULL THEN
    INSERT INTO public.period_incentive_records (
      tenant_id, user_id, rule_id, period_type, period_start, period_end,
      target_value, achieved_value, slab_achieved, incentive_amount,
      deal_ids, payout_status, final_amount
    ) VALUES (
      _tenant_id, _user_id, v_rule.id, _period_type, _period_start, _period_end,
      v_target, v_total_revenue, v_slab_label, v_amount,
      v_deal_ids, 'draft'::incentive_payout_status, v_amount
    ) RETURNING id INTO v_record_id;
  ELSE
    -- Only refresh financial fields if record is still in draft / calculated / pending_manager
    IF v_existing.payout_status IN ('draft','calculated','pending_manager') THEN
      UPDATE public.period_incentive_records
      SET target_value = v_target,
          achieved_value = v_total_revenue,
          slab_achieved = v_slab_label,
          incentive_amount = v_amount,
          rule_id = v_rule.id,
          deal_ids = v_deal_ids,
          final_amount = v_amount - COALESCE(deductions,0),
          updated_at = now()
      WHERE id = v_existing.id;
    END IF;
    v_record_id := v_existing.id;
  END IF;

  RETURN v_record_id;
END;
$$;

-- 4. Wallet refresh
CREATE OR REPLACE FUNCTION public.refresh_incentive_wallet(_tenant_id uuid, _user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_earned numeric := 0;
  v_pending numeric := 0;
  v_approved numeric := 0;
  v_paid numeric := 0;
  v_deductions numeric := 0;
BEGIN
  SELECT
    COALESCE(SUM(incentive_amount),0),
    COALESCE(SUM(incentive_amount) FILTER (WHERE payout_status IN ('draft','calculated','pending_manager','pending_admin')),0),
    COALESCE(SUM(incentive_amount) FILTER (WHERE payout_status = 'approved'),0),
    COALESCE(SUM(COALESCE(final_amount,incentive_amount)) FILTER (WHERE payout_status = 'paid'),0),
    COALESCE(SUM(deductions),0)
  INTO v_earned, v_pending, v_approved, v_paid, v_deductions
  FROM public.period_incentive_records
  WHERE tenant_id = _tenant_id AND user_id = _user_id;

  INSERT INTO public.incentive_wallet (tenant_id, user_id, total_earned, total_pending, total_approved, total_paid, total_deductions, last_updated)
  VALUES (_tenant_id, _user_id, v_earned, v_pending, v_approved, v_paid, v_deductions, now())
  ON CONFLICT (tenant_id, user_id) DO UPDATE
  SET total_earned = EXCLUDED.total_earned,
      total_pending = EXCLUDED.total_pending,
      total_approved = EXCLUDED.total_approved,
      total_paid = EXCLUDED.total_paid,
      total_deductions = EXCLUDED.total_deductions,
      last_updated = now();
END;
$$;

GRANT EXECUTE ON FUNCTION public.recalculate_period_incentives(uuid,uuid,incentive_period_type,date,date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_incentive_wallet(uuid,uuid) TO authenticated;
