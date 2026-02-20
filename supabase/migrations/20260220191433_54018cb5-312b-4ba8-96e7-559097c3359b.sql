
-- 1. Add lead_id and closure_id to daily_call_logs for module integration
ALTER TABLE public.daily_call_logs 
ADD COLUMN IF NOT EXISTS lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS closure_id uuid REFERENCES public.closures(id) ON DELETE SET NULL;

-- 2. Fix the broken auto_create_task_on_call trigger function
-- It was referencing NEW.lead_id which didn't exist in the table
CREATE OR REPLACE FUNCTION public.auto_create_task_on_call()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only create tasks for relevant outcomes (valid enum values only)
  IF NEW.call_outcome IN ('interested', 'call_back') THEN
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
      CASE 
        WHEN NEW.lead_id IS NOT NULL THEN 'lead'
        WHEN NEW.closure_id IS NOT NULL THEN 'closure'
        WHEN NEW.prospect_id IS NOT NULL THEN 'prospect'
        ELSE 'call_log'
      END,
      COALESCE(NEW.lead_id, NEW.closure_id, NEW.prospect_id, NEW.id),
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
$function$;

-- 3. Re-attach the trigger (drop and recreate to ensure it's active)
DROP TRIGGER IF EXISTS auto_create_task_on_call_trigger ON public.daily_call_logs;
CREATE TRIGGER auto_create_task_on_call_trigger
  AFTER INSERT ON public.daily_call_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_task_on_call();
