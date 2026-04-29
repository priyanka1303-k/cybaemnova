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
  v_slab_label TEXT;
  v_tenant_id UUID;
  v_user_id UUID;
BEGIN
  -- Closures table uses assigned_to (not sales_executive_id). Fall back to created_by.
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
    IF v_target.target_type = 'deal_count' THEN
      SELECT COUNT(*)::NUMERIC INTO v_achieved
      FROM closures
      WHERE assigned_to = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_target.target_start_date::timestamptz
        AND created_at <= (v_target.target_end_date::date + interval '1 day' - interval '1 second')::timestamptz;
    ELSE
      SELECT COALESCE(SUM(amount), 0) INTO v_achieved
      FROM closures
      WHERE assigned_to = v_user_id
        AND is_archived = false
        AND tenant_id = v_tenant_id
        AND created_at >= v_target.target_start_date::timestamptz
        AND created_at <= (v_target.target_end_date::date + interval '1 day' - interval '1 second')::timestamptz;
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
    v_slab_label := 'No plan assigned';

    IF v_plan.id IS NOT NULL THEN
      IF v_plan.unlock_condition = 'after_target' AND v_achievement_pct < v_plan.unlock_percentage THEN
        v_incentive := 0;
        v_slab_label := 'Below unlock threshold';
      ELSE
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
          v_slab_label := COALESCE(v_slab.slab_label, 'Slab ' || v_slab.min_percentage_achievement::text || '%+');
        END IF;
      END IF;
    END IF;

    INSERT INTO incentive_calculations (
      tenant_id, user_id, target_id, plan_id, slab_id,
      achieved_amount, achievement_percentage, incentive_amount, slab_label,
      calculation_period_start, calculation_period_end
    ) VALUES (
      v_tenant_id, v_user_id, v_target.id, v_plan.id, v_slab.id,
      v_achieved, v_achievement_pct, v_incentive, v_slab_label,
      v_target.target_start_date, v_target.target_end_date
    )
    ON CONFLICT (user_id, target_id) DO UPDATE SET
      achieved_amount = EXCLUDED.achieved_amount,
      achievement_percentage = EXCLUDED.achievement_percentage,
      incentive_amount = EXCLUDED.incentive_amount,
      slab_label = EXCLUDED.slab_label,
      plan_id = EXCLUDED.plan_id,
      slab_id = EXCLUDED.slab_id,
      updated_at = now();
  END LOOP;

  RETURN NEW;
END;
$function$;