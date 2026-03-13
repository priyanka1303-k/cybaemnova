CREATE OR REPLACE FUNCTION public.notify_lead_assigned()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lead_name text;
  v_assigner_name text;
BEGIN
  SELECT business_name INTO v_lead_name FROM public.leads WHERE id = NEW.lead_id;
  SELECT full_name INTO v_assigner_name FROM public.profiles WHERE id = NEW.assigned_by;
  
  PERFORM create_notification(
    NEW.user_id,
    'lead_assigned',
    'Lead Assigned',
    COALESCE(v_assigner_name, 'Someone') || ' assigned lead: ' || COALESCE(v_lead_name, 'Unknown'),
    'sales',
    'lead',
    NEW.lead_id,
    NEW.tenant_id,
    'high'
  );
  RETURN NEW;
END;
$$;