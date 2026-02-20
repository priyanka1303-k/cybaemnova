
-- Fix trigger that uses old 'callback' value instead of correct 'call_back' enum value
CREATE OR REPLACE FUNCTION public.auto_create_task_on_call()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.call_outcome IN ('interested', 'call_back', 'follow_up') THEN
    INSERT INTO public.tasks (
      title,
      linked_entity_type,
      linked_entity_id,
      owner_id,
      due_date,
      priority,
      is_auto_created,
      auto_trigger_type,
      tenant_id
    ) VALUES (
      CASE NEW.call_outcome
        WHEN 'call_back' THEN 'Follow up call - Callback requested'
        WHEN 'interested' THEN 'Follow up - Lead showed interest'
        ELSE 'Follow up required'
      END,
      CASE WHEN NEW.lead_id IS NOT NULL THEN 'lead' ELSE 'prospect' END,
      COALESCE(NEW.lead_id, NEW.prospect_id),
      NEW.sales_executive_id,
      COALESCE(NEW.callback_datetime, now() + INTERVAL '1 day'),
      CASE NEW.call_outcome WHEN 'call_back' THEN 'high'::task_priority ELSE 'medium'::task_priority END,
      true,
      'call_outcome_' || NEW.call_outcome,
      NEW.tenant_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
