CREATE OR REPLACE FUNCTION public.apply_ticket_category_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  sub_parent_id uuid;
  sub_default_priority ticket_priority;
  sub_default_sla_hours int;
  sub_default_response_hours int;
  cat_default_priority ticket_priority;
  cat_default_sla_hours int;
  cat_default_response_hours int;
  pool_user uuid;
  v_priority ticket_priority;
  v_sla_hours int;
  v_response_hours int;
BEGIN
  IF NEW.subcategory_id IS NOT NULL THEN
    SELECT parent_id, default_priority, default_sla_hours, default_response_hours
    INTO sub_parent_id, sub_default_priority, sub_default_sla_hours, sub_default_response_hours
    FROM public.ticket_categories
    WHERE id = NEW.subcategory_id;

    IF FOUND AND NEW.category_id IS NULL THEN
      NEW.category_id := sub_parent_id;
    END IF;
  END IF;

  IF NEW.category_id IS NOT NULL THEN
    SELECT default_priority, default_sla_hours, default_response_hours
    INTO cat_default_priority, cat_default_sla_hours, cat_default_response_hours
    FROM public.ticket_categories
    WHERE id = NEW.category_id;
  END IF;

  v_priority := COALESCE(NEW.priority, sub_default_priority, cat_default_priority, 'medium'::ticket_priority);
  v_sla_hours := COALESCE(NEW.sla_hours, sub_default_sla_hours, cat_default_sla_hours, 24);
  v_response_hours := COALESCE(NEW.response_sla_hours, sub_default_response_hours, cat_default_response_hours, 4);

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