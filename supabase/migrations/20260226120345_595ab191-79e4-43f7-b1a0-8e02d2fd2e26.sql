-- Drop the broken trigger and function that reference removed 'non_relevant' enum value
DROP TRIGGER IF EXISTS trg_handle_non_relevant_lead ON public.leads;
DROP FUNCTION IF EXISTS public.handle_non_relevant_lead();

-- Recreate the function to use the correct 'not_interested' status instead
CREATE OR REPLACE FUNCTION public.handle_non_relevant_lead()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.call_status = 'not_interested' THEN
    NEW.is_scoring_excluded := true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Recreate the trigger
CREATE TRIGGER trg_handle_non_relevant_lead
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_non_relevant_lead();