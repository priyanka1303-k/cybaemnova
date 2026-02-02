
-- Drop the existing trigger first
DROP TRIGGER IF EXISTS trigger_calculate_multidimensional_score ON public.ai_prospects;

-- Create a new version of the function that doesn't try to insert history on INSERT
CREATE OR REPLACE FUNCTION public.calculate_multidimensional_score()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_firmographic INTEGER := 0;
  v_intent INTEGER := 0;
  v_urgency INTEGER := 0;
  v_budget INTEGER := 0;
  v_overall INTEGER;
  v_confidence INTEGER := 50;
  v_hot_reason TEXT := '';
BEGIN
  -- Firmographic scoring
  IF NEW.employee_size_min >= 25 AND NEW.employee_size_max <= 150 THEN
    v_firmographic := v_firmographic + 30;
  ELSIF NEW.employee_size_min >= 10 THEN
    v_firmographic := v_firmographic + 15;
  END IF;
  
  IF NEW.industry IS NOT NULL THEN v_firmographic := v_firmographic + 10; END IF;
  IF NEW.website IS NOT NULL THEN v_firmographic := v_firmographic + 10; END IF;
  
  -- Intent scoring (from signals count) - only for updates when record exists
  IF TG_OP = 'UPDATE' THEN
    SELECT COALESCE(SUM(points_awarded), 0) INTO v_intent
    FROM public.ai_prospect_it_signals
    WHERE prospect_id = NEW.id AND is_active = true;
    v_intent := LEAST(v_intent, 100);
  END IF;
  
  -- Urgency scoring
  IF NEW.call_immediately = true THEN
    v_urgency := 80;
    v_hot_reason := 'Immediate call required - ';
  END IF;
  
  -- Budget likelihood (based on company size and signals)
  IF NEW.employee_size_min >= 50 THEN v_budget := v_budget + 30; END IF;
  IF NEW.revenue_range_min >= 1000000 THEN v_budget := v_budget + 30; END IF;
  
  -- Calculate overall
  v_overall := (v_firmographic * 0.2 + v_intent * 0.4 + v_urgency * 0.25 + v_budget * 0.15)::INTEGER;
  
  -- Determine hot reason
  IF v_intent > 50 THEN v_hot_reason := v_hot_reason || 'High intent signals. '; END IF;
  IF v_firmographic > 30 THEN v_hot_reason := v_hot_reason || 'Ideal company profile. '; END IF;
  
  -- Confidence based on data completeness
  IF NEW.primary_contact_email IS NOT NULL THEN v_confidence := v_confidence + 15; END IF;
  IF NEW.ai_research_summary IS NOT NULL THEN v_confidence := v_confidence + 20; END IF;
  IF NEW.primary_contact_phone IS NOT NULL THEN v_confidence := v_confidence + 15; END IF;
  
  -- Update the record
  NEW.firmographic_score := v_firmographic;
  NEW.intent_strength_score := v_intent;
  NEW.urgency_score := v_urgency;
  NEW.budget_likelihood := v_budget;
  NEW.score_confidence := LEAST(v_confidence, 100);
  NEW.hot_reason := NULLIF(TRIM(v_hot_reason), '');
  
  RETURN NEW;
END;
$function$;

-- Create BEFORE trigger for score calculation (without history insert)
CREATE TRIGGER trigger_calculate_multidimensional_score
BEFORE INSERT OR UPDATE ON public.ai_prospects
FOR EACH ROW
EXECUTE FUNCTION public.calculate_multidimensional_score();

-- Create separate AFTER trigger function for score history logging
CREATE OR REPLACE FUNCTION public.log_prospect_score_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.ai_prospect_score_history (
    tenant_id, prospect_id, overall_score, firmographic_score, intent_score,
    urgency_score, budget_likelihood, confidence_percent, score_reason
  ) VALUES (
    NEW.tenant_id, 
    NEW.id, 
    COALESCE(NEW.lead_score, 0), 
    COALESCE(NEW.firmographic_score, 0), 
    COALESCE(NEW.intent_strength_score, 0),
    COALESCE(NEW.urgency_score, 0), 
    COALESCE(NEW.budget_likelihood, 0), 
    COALESCE(NEW.score_confidence, 50), 
    NEW.hot_reason
  );
  RETURN NEW;
END;
$function$;

-- Create AFTER trigger for history logging (only on UPDATE to avoid initial insert noise)
DROP TRIGGER IF EXISTS trigger_log_prospect_score_history ON public.ai_prospects;
CREATE TRIGGER trigger_log_prospect_score_history
AFTER UPDATE ON public.ai_prospects
FOR EACH ROW
WHEN (OLD.lead_score IS DISTINCT FROM NEW.lead_score 
   OR OLD.firmographic_score IS DISTINCT FROM NEW.firmographic_score
   OR OLD.intent_strength_score IS DISTINCT FROM NEW.intent_strength_score)
EXECUTE FUNCTION public.log_prospect_score_history();
