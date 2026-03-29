CREATE OR REPLACE FUNCTION public.notify_closure_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assignee record;
  v_status_text text;
BEGIN
  IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
    v_status_text := COALESCE(NEW.payment_status::text, 'updated');
    
    FOR v_assignee IN
      SELECT user_id FROM public.closure_assignments WHERE closure_id = NEW.id
    LOOP
      PERFORM create_notification(
        v_assignee.user_id,
        'deal_updated',
        'Deal Status Updated',
        'Deal updated to ' || v_status_text,
        'sales',
        'closure',
        NEW.id,
        NEW.tenant_id
      );
    END LOOP;
    IF NEW.created_by IS NOT NULL THEN
      PERFORM create_notification(
        NEW.created_by,
        'deal_updated',
        'Deal Status Updated',
        'Your deal moved to ' || v_status_text,
        'sales',
        'closure',
        NEW.id,
        NEW.tenant_id
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;