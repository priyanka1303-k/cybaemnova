CREATE OR REPLACE FUNCTION public.auto_calculate_incentives()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_target RECORD;
  v_plan RECORD;
  v_slab RECORD;
  v_achieved NUMERIC;
  v_achievement_pct NUMERIC;
  v_incentive NUMERIC;
  v_tenant_id UUID;
  v_user_id UUID;
  v_period_start DATE;
  v_period_end DATE;
BEGIN
  v_user_id := COALESCE(NEW.assigned_to, OLD.assigned_to, NEW.created_by, OLD.created_by);
  v_tenant_id := COALESCE(NEW.tenant_id, OLD.tenant_id);

  IF v_user_id IS NULL OR v_tenant_id IS NULL THEN
    RETURN NEW;
  END IF;

  FOR v_target IN
    SELECT * FROM user_sales_targets
    WHERE user_id = v_user_id
      AND is_active = true
      AND tenant_id = v_tenant_id
  LOOP
    v_period_start := v_target.target_start_date;
    v_period_end := v_target.target_end_date;

    IF v_target.target_type = 'deal_count' THEN
      SELECT COUNT(*)::NUMERIC INTO v_achieved
      FROM closures
      WHERE assigned_to = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_period_start::timestamptz
        AND created_at <= (v_period_end::date + interval '1 day' - interval '1 second')::timestamptz;
    ELSE
      SELECT COALESCE(SUM(amount), 0) INTO v_achieved
      FROM closures
      WHERE assigned_to = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_period_start::timestamptz
        AND created_at <= (v_period_end::date + interval '1 day' - interval '1 second')::timestamptz;
    END IF;

    v_achievement_pct := CASE WHEN v_target.target_amount > 0 THEN (v_achieved / v_target.target_amount) * 100 ELSE 0 END;

    SELECT eip.* INTO v_plan
    FROM enterprise_incentive_plans eip
    JOIN user_incentive_assignments uia ON uia.plan_id = eip.id
    WHERE uia.user_id = v_user_id
      AND uia.is_active = true
      AND eip.is_active = true
    LIMIT 1;

    v_incentive := 0;

    IF v_plan.id IS NOT NULL THEN
      IF NOT (v_plan.unlock_condition = 'after_target' AND v_achievement_pct < COALESCE(v_plan.unlock_percentage, 0)) THEN
        SELECT * INTO v_slab
        FROM enterprise_incentive_slabs
        WHERE plan_id = v_plan.id
          AND v_achievement_pct >= min_percentage_achievement
          AND (max_percentage_achievement IS NULL OR v_achievement_pct <= max_percentage_achievement)
        ORDER BY min_percentage_achievement DESC
        LIMIT 1;

        IF v_slab.id IS NOT NULL THEN
          IF v_slab.payout_type = 'percentage' THEN
            v_incentive := (v_achieved * v_slab.payout_value) / 100;
          ELSE
            v_incentive := v_slab.payout_value;
          END IF;
        END IF;
      END IF;
    END IF;

    INSERT INTO incentive_calculations (
      tenant_id, user_id, plan_id,
      period_type, period_start, period_end,
      target_value, achieved_value, achievement_percentage,
      base_incentive, total_incentive, status
    ) VALUES (
      v_tenant_id, v_user_id, v_plan.id,
      'monthly', v_period_start, v_period_end,
      v_target.target_amount, v_achieved, v_achievement_pct,
      v_incentive, v_incentive, 'calculated'
    )
    ON CONFLICT (tenant_id, user_id, period_start, period_type) DO UPDATE SET
      achieved_value = EXCLUDED.achieved_value,
      achievement_percentage = EXCLUDED.achievement_percentage,
      base_incentive = EXCLUDED.base_incentive,
      total_incentive = EXCLUDED.total_incentive,
      target_value = EXCLUDED.target_value,
      plan_id = EXCLUDED.plan_id,
      updated_at = now();
  END LOOP;

  RETURN NEW;

EXCEPTION WHEN OTHERS THEN
  -- Never block deal creation due to incentive recalculation failure
  RAISE WARNING 'auto_calculate_incentives failed: %', SQLERRM;
  RETURN NEW;
END;
$function$;