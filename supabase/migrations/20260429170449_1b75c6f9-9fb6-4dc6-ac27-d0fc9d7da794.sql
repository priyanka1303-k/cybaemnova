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

  IF v_target.revenue_basis = 'eligible' THEN
    SELECT
      COALESCE(SUM(
        CASE
          WHEN COALESCE(c.payment_type::text, 'one_time') IN ('monthly','quarterly','yearly','custom')
               AND COALESCE(c.total_value, 0) > 0
            THEN c.total_value
          WHEN c.payment_status::text = 'paid'
            THEN COALESCE(c.amount, 0)
          WHEN c.payment_status::text = 'partial'
            THEN COALESCE((
              SELECT SUM(pm.received_amount)
              FROM public.payment_milestones pm
              WHERE pm.closure_id = c.id
            ), 0)
          ELSE 0
        END
      ), 0),
      COUNT(*) FILTER (
        WHERE (COALESCE(c.payment_type::text, 'one_time') IN ('monthly','quarterly','yearly','custom')
               AND COALESCE(c.total_value, 0) > 0)
           OR c.payment_status::text IN ('paid','partial')
      )
    INTO v_revenue, v_deal_count
    FROM public.closures c
    WHERE c.assigned_to = v_target.user_id
      AND c.tenant_id = v_target.tenant_id
      AND COALESCE(c.is_archived, false) = false
      AND c.created_at::date BETWEEN v_target.target_start_date AND v_target.target_end_date;
  ELSE
    SELECT
      COALESCE(SUM(
        CASE
          WHEN COALESCE(c.payment_type::text, 'one_time') IN ('monthly','quarterly','yearly','custom')
               AND COALESCE(c.total_value, 0) > 0
            THEN c.total_value
          ELSE COALESCE(c.amount, 0)
        END
      ), 0),
      COUNT(*)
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

DROP TRIGGER IF EXISTS trg_closures_target_recompute ON public.closures;
CREATE TRIGGER trg_closures_target_recompute
  AFTER INSERT OR UPDATE OF amount, total_value, payment_type, payment_status, assigned_to, is_archived, created_at OR DELETE
  ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_closures_recompute_targets();

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.user_sales_targets WHERE is_active = true LOOP
    PERFORM public.recompute_target_achievement(r.id);
  END LOOP;
END $$;