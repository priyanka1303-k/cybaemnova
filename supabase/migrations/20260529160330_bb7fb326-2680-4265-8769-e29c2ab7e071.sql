CREATE OR REPLACE FUNCTION public.apply_ticket_category_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  cat record;
  sub record;
  has_cat boolean := false;
  has_sub boolean := false;
  pool_user uuid;
  v_priority ticket_priority;
  v_sla_hours int;
  v_response_hours int;
BEGIN
  IF NEW.subcategory_id IS NOT NULL THEN
    SELECT * INTO sub FROM public.ticket_categories WHERE id = NEW.subcategory_id;
    has_sub := FOUND;
    IF has_sub AND sub.id IS NOT NULL AND NEW.category_id IS NULL THEN
      NEW.category_id := sub.parent_id;
    END IF;
  END IF;

  IF NEW.category_id IS NOT NULL THEN
    SELECT * INTO cat FROM public.ticket_categories WHERE id = NEW.category_id;
    has_cat := FOUND;
  END IF;

  v_priority := COALESCE(
    NEW.priority,
    CASE WHEN has_sub THEN sub.default_priority END,
    CASE WHEN has_cat THEN cat.default_priority END,
    'medium'::ticket_priority
  );
  v_sla_hours := COALESCE(
    NEW.sla_hours,
    CASE WHEN has_sub THEN sub.default_sla_hours END,
    CASE WHEN has_cat THEN cat.default_sla_hours END,
    24
  );
  v_response_hours := COALESCE(
    NEW.response_sla_hours,
    CASE WHEN has_sub THEN sub.default_response_hours END,
    CASE WHEN has_cat THEN cat.default_response_hours END,
    4
  );

  NEW.priority := v_priority;
  NEW.sla_hours := v_sla_hours;
  NEW.response_sla_hours := v_response_hours;

  IF NEW.sla_deadline IS NULL THEN
    NEW.sla_deadline := COALESCE(NEW.created_at, now()) + (v_sla_hours || ' hours')::interval;
  END IF;
  IF NEW.resolution_due_at IS NULL THEN
    NEW.resolution_due_at := NEW.sla_deadline;
  END IF;
  IF NEW.response_due_at IS NULL THEN
    NEW.response_due_at := COALESCE(NEW.created_at, now()) + (v_response_hours || ' hours')::interval;
  END IF;

  IF NEW.assigned_to IS NULL AND NEW.category_id IS NOT NULL THEN
    SELECT user_id INTO pool_user
    FROM public.itsm_assignment_pool
    WHERE tenant_id = NEW.tenant_id
      AND is_active = true
      AND (category_id = NEW.category_id OR category_id IS NULL)
    ORDER BY (category_id = NEW.category_id) DESC NULLS LAST,
             COALESCE(last_assigned_at, '1970-01-01'::timestamptz) ASC,
             assignment_count ASC
    LIMIT 1;

    IF pool_user IS NOT NULL THEN
      NEW.assigned_to := pool_user;
      IF NEW.status = 'open' THEN NEW.status := 'in_progress'; END IF;

      UPDATE public.itsm_assignment_pool
      SET last_assigned_at = now(),
          assignment_count = assignment_count + 1
      WHERE tenant_id = NEW.tenant_id AND user_id = pool_user
        AND (category_id = NEW.category_id OR category_id IS NULL);
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;