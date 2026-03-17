
-- Auto-recalculate incentive tracking when closures change
-- This function finds all active targets for the sales executive and recalculates their tracking records

CREATE OR REPLACE FUNCTION public.auto_calculate_incentives()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target RECORD;
  v_plan RECORD;
  v_slab RECORD;
  v_achieved NUMERIC;
  v_achievement_pct NUMERIC;
  v_incentive NUMERIC;
  v_slab_label TEXT;
  v_tenant_id UUID;
  v_user_id UUID;
BEGIN
  -- Determine the user and tenant
  v_user_id := COALESCE(NEW.sales_executive_id, OLD.sales_executive_id);
  v_tenant_id := COALESCE(NEW.tenant_id, OLD.tenant_id);

  -- Loop through all active targets for this user
  FOR v_target IN
    SELECT * FROM user_sales_targets
    WHERE user_id = v_user_id
      AND is_active = true
      AND tenant_id = v_tenant_id
  LOOP
    -- Calculate achieved amount from closures in the target period
    IF v_target.target_type = 'deal_count' THEN
      SELECT COUNT(*)::NUMERIC INTO v_achieved
      FROM closures
      WHERE sales_executive_id = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_target.target_start_date::timestamptz
        AND created_at <= (v_target.target_end_date::date + interval '1 day' - interval '1 second')::timestamptz;
    ELSE
      SELECT COALESCE(SUM(amount), 0) INTO v_achieved
      FROM closures
      WHERE sales_executive_id = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_target.target_start_date::timestamptz
        AND created_at <= (v_target.target_end_date::date + interval '1 day' - interval '1 second')::timestamptz;
    END IF;

    -- Calculate achievement percentage
    v_achievement_pct := CASE WHEN v_target.target_amount > 0 THEN (v_achieved / v_target.target_amount) * 100 ELSE 0 END;

    -- Find applicable plan for this user
    SELECT eip.* INTO v_plan
    FROM enterprise_incentive_plans eip
    JOIN user_incentive_assignments uia ON uia.plan_id = eip.id
    WHERE uia.user_id = v_user_id
      AND uia.is_active = true
      AND eip.is_active = true
    LIMIT 1;

    -- Default incentive values
    v_incentive := 0;
    v_slab_label := 'No plan assigned';

    -- If a plan exists, find the applicable slab
    IF v_plan.id IS NOT NULL THEN
      -- Check unlock condition
      IF v_plan.unlock_condition = 'after_target' AND v_achievement_pct < v_plan.unlock_percentage THEN
        v_incentive := 0;
        v_slab_label := 'Below unlock threshold';
      ELSE
        -- Find best matching slab
        SELECT * INTO v_slab
        FROM enterprise_incentive_slabs
        WHERE plan_id = v_plan.id
          AND v_achievement_pct >= min_percentage_achievement
          AND (max_percentage_achievement IS NULL OR v_achievement_pct <= max_percentage_achievement)
        ORDER BY min_percentage_achievement DESC
        LIMIT 1;

        IF v_slab.id IS NOT NULL THEN
          IF v_slab.incentive_percentage > 0 THEN
            v_incentive := (v_achieved * v_slab.incentive_percentage) / 100;
          ELSE
            v_incentive := v_slab.fixed_bonus;
          END IF;
          v_slab_label := COALESCE(v_slab.label, v_slab.min_percentage_achievement || '%+');
        ELSE
          v_slab_label := 'No applicable slab';
        END IF;
      END IF;
    END IF;

    -- Determine incentive status
    -- Upsert into user_incentive_tracking
    INSERT INTO user_incentive_tracking (
      tenant_id, user_id, target_id, plan_id,
      period_start, period_end,
      achieved_amount, achievement_percentage,
      slab_label, calculated_incentive,
      incentive_status, calculation_reason, calculated_at, updated_at
    ) VALUES (
      v_tenant_id, v_user_id, v_target.id, v_plan.id,
      v_target.target_start_date, v_target.target_end_date,
      v_achieved, v_achievement_pct,
      v_slab_label, v_incentive,
      CASE WHEN v_incentive > 0 THEN 'unlocked' ELSE 'locked' END,
      'Auto-calculated on closure',
      now(), now()
    )
    ON CONFLICT (tenant_id, user_id, target_id)
    DO UPDATE SET
      achieved_amount = EXCLUDED.achieved_amount,
      achievement_percentage = EXCLUDED.achievement_percentage,
      slab_label = EXCLUDED.slab_label,
      calculated_incentive = EXCLUDED.calculated_incentive,
      incentive_status = CASE
        WHEN user_incentive_tracking.incentive_status IN ('approved', 'paid') THEN user_incentive_tracking.incentive_status
        ELSE EXCLUDED.incentive_status
      END,
      calculation_reason = 'Auto-recalculated on closure',
      calculated_at = now(),
      updated_at = now();

    -- Also upsert into incentive_calculations for the enterprise dashboard
    INSERT INTO incentive_calculations (
      tenant_id, user_id, plan_id,
      period_type, period_start, period_end,
      target_value, achieved_value, achievement_percentage,
      base_incentive, bonus_incentive, team_share, deductions,
      total_incentive, calculation_details, status,
      created_at, updated_at
    ) VALUES (
      v_tenant_id, v_user_id, v_plan.id,
      v_target.target_period,
      v_target.target_start_date, v_target.target_end_date,
      v_target.target_amount, v_achieved, v_achievement_pct,
      v_incentive, 0, 0, 0,
      v_incentive,
      jsonb_build_object('slab_label', v_slab_label, 'auto_calculated', true),
      'calculated',
      now(), now()
    )
    ON CONFLICT (tenant_id, user_id, period_start, period_type)
    DO UPDATE SET
      achieved_value = EXCLUDED.achieved_value,
      achievement_percentage = EXCLUDED.achievement_percentage,
      base_incentive = EXCLUDED.base_incentive,
      total_incentive = EXCLUDED.total_incentive,
      calculation_details = EXCLUDED.calculation_details,
      target_value = EXCLUDED.target_value,
      plan_id = EXCLUDED.plan_id,
      status = CASE
        WHEN incentive_calculations.status IN ('admin_approved', 'paid') THEN incentive_calculations.status
        ELSE 'calculated'
      END,
      updated_at = now();

    -- Also update incentive_summary_cache
    INSERT INTO incentive_summary_cache (
      entity_type, entity_id, period_type, period_key,
      total_target, total_achieved, total_incentive,
      pending_approval_count, deals_count, last_calculated_at
    ) VALUES (
      'user', v_user_id, v_target.target_period,
      to_char(v_target.target_start_date::date, 'YYYY-MM'),
      v_target.target_amount, v_achieved, v_incentive,
      0, 0, now()
    )
    ON CONFLICT (entity_type, entity_id, period_type, period_key)
    DO UPDATE SET
      total_target = EXCLUDED.total_target,
      total_achieved = EXCLUDED.total_achieved,
      total_incentive = EXCLUDED.total_incentive,
      last_calculated_at = now();

  END LOOP;

  RETURN NEW;
END;
$$;

-- Add unique constraints needed for upsert
DO $$ 
BEGIN
  -- For user_incentive_tracking upsert
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_incentive_tracking_tenant_user_target_uq'
  ) THEN
    ALTER TABLE user_incentive_tracking
    ADD CONSTRAINT user_incentive_tracking_tenant_user_target_uq
    UNIQUE (tenant_id, user_id, target_id);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
  -- For incentive_calculations upsert
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'incentive_calculations_tenant_user_period_uq'
  ) THEN
    ALTER TABLE incentive_calculations
    ADD CONSTRAINT incentive_calculations_tenant_user_period_uq
    UNIQUE (tenant_id, user_id, period_start, period_type);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Create trigger on closures table
DROP TRIGGER IF EXISTS trigger_auto_calculate_incentives ON closures;
CREATE TRIGGER trigger_auto_calculate_incentives
  AFTER INSERT OR UPDATE OF amount, is_archived ON closures
  FOR EACH ROW
  EXECUTE FUNCTION auto_calculate_incentives();
