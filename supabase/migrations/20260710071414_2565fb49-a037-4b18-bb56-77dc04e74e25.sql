
-- Prevent assigning tickets to deleted users at the database level
CREATE OR REPLACE FUNCTION public.block_deleted_user_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_email text;
  v_user_id uuid;
BEGIN
  IF TG_TABLE_NAME IN ('it_ticket_assignees', 'support_ticket_assignees') THEN
    v_user_id := NEW.user_id;
  ELSE
    v_user_id := NEW.assigned_to;
  END IF;

  IF v_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT full_name, email INTO v_full_name, v_email
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_full_name = '[Deleted User]' OR v_email LIKE '%@removed.local' THEN
    RAISE EXCEPTION 'Cannot assign ticket to a deleted user (%).', v_user_id
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_block_deleted_it_assignee ON public.it_ticket_assignees;
CREATE TRIGGER trg_block_deleted_it_assignee
  BEFORE INSERT OR UPDATE ON public.it_ticket_assignees
  FOR EACH ROW EXECUTE FUNCTION public.block_deleted_user_assignment();

DROP TRIGGER IF EXISTS trg_block_deleted_support_assignee ON public.support_ticket_assignees;
CREATE TRIGGER trg_block_deleted_support_assignee
  BEFORE INSERT OR UPDATE ON public.support_ticket_assignees
  FOR EACH ROW EXECUTE FUNCTION public.block_deleted_user_assignment();

DROP TRIGGER IF EXISTS trg_block_deleted_it_ticket_assigned_to ON public.it_tickets;
CREATE TRIGGER trg_block_deleted_it_ticket_assigned_to
  BEFORE INSERT OR UPDATE OF assigned_to ON public.it_tickets
  FOR EACH ROW EXECUTE FUNCTION public.block_deleted_user_assignment();

DROP TRIGGER IF EXISTS trg_block_deleted_support_ticket_assigned_to ON public.support_tickets;
CREATE TRIGGER trg_block_deleted_support_ticket_assigned_to
  BEFORE INSERT OR UPDATE OF assigned_to ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.block_deleted_user_assignment();
