-- Disable CRM activity email queuing for non-creation lead events
CREATE OR REPLACE FUNCTION public.queue_crm_activity_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Completely disable sending email for non-creation CRM activity alerts (only send for lead creation)
  -- Skip queuing activity email for lead status updates, lead edits, and lead assignments
  IF NEW.entity_type IN ('lead', 'prospect', 'CRM', 'leads', 'prospects') AND NEW.action_type NOT IN ('created', 'create', 'add', 'added') THEN
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;
