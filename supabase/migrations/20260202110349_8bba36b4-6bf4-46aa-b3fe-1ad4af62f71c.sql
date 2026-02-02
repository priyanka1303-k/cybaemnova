-- Fix the calculate_it_prospect_score function to use proper type casting
CREATE OR REPLACE FUNCTION public.calculate_it_prospect_score(p_prospect_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_base_score INTEGER := 0;
  v_it_signal_score INTEGER := 0;
  v_firmographic_score INTEGER := 0;
  v_intent_score INTEGER := 0;
  v_freshness_penalty INTEGER := 0;
  v_final_score INTEGER;
  v_prospect RECORD;
  v_signal RECORD;
  v_call_immediately BOOLEAN := false;
BEGIN
  -- Get prospect data
  SELECT * INTO v_prospect FROM public.ai_prospects WHERE id = p_prospect_id;
  
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  
  -- Base score for data completeness (0-15)
  IF v_prospect.company_name IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.website IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.industry IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.primary_contact_email IS NOT NULL THEN v_base_score := v_base_score + 4; END IF;
  IF v_prospect.primary_contact_phone IS NOT NULL THEN v_base_score := v_base_score + 3; END IF;
  IF v_prospect.ai_research_summary IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  
  -- IT Signal scoring (0-50)
  FOR v_signal IN (
    SELECT signal_category, points_awarded, is_active
    FROM public.ai_prospect_it_signals
    WHERE prospect_id = p_prospect_id AND is_active = true
  ) LOOP
    v_it_signal_score := v_it_signal_score + COALESCE(v_signal.points_awarded, 10);
    IF v_signal.signal_category = 'job_posting' THEN
      v_call_immediately := true;
    END IF;
  END LOOP;
  
  -- Apply IT intent signal scoring from intent_signals table
  FOR v_signal IN (
    SELECT signal_type, strength
    FROM public.ai_prospect_intent_signals
    WHERE prospect_id = p_prospect_id AND is_active = true
  ) LOOP
    CASE v_signal.signal_type::text
      WHEN 'cloud_devops' THEN v_intent_score := v_intent_score + 30;
      WHEN 'cybersecurity' THEN v_intent_score := v_intent_score + 25;
      WHEN 'it_manager_hiring' THEN v_intent_score := v_intent_score + 20;
      WHEN 'tech_adoption' THEN v_intent_score := v_intent_score + 20;
      WHEN 'hiring' THEN v_intent_score := v_intent_score + 15;
      WHEN 'funding' THEN v_intent_score := v_intent_score + 15;
      WHEN 'expansion' THEN v_intent_score := v_intent_score + 10;
      WHEN 'office_expansion' THEN v_intent_score := v_intent_score + 10;
      ELSE v_intent_score := v_intent_score + 5;
    END CASE;
  END LOOP;
  
  -- Firmographic score (0-20)
  IF v_prospect.employee_size_min >= 50 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.employee_size_min >= 200 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.revenue_range_min >= 1000000 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.revenue_range_min >= 10000000 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  
  -- Calculate final score
  v_final_score := v_base_score + v_it_signal_score + v_firmographic_score + v_intent_score - v_freshness_penalty;
  v_final_score := GREATEST(0, LEAST(100, v_final_score));
  
  -- Update prospect with new score and classification (using proper type casting)
  UPDATE public.ai_prospects
  SET 
    lead_score = v_final_score,
    lead_classification = CASE
      WHEN v_final_score >= 80 THEN 'hot'::lead_classification
      WHEN v_final_score >= 50 THEN 'warm'::lead_classification
      ELSE 'cold'::lead_classification
    END,
    conversion_probability = (v_final_score * 0.85)::NUMERIC(5,2),
    intent_level = CASE
      WHEN v_it_signal_score >= 35 THEN 'high'::intent_level
      WHEN v_it_signal_score >= 15 THEN 'medium'::intent_level
      ELSE 'low'::intent_level
    END,
    call_immediately = v_call_immediately,
    priority_rank = CASE
      WHEN v_final_score >= 80 THEN 1
      WHEN v_final_score >= 50 THEN 2
      ELSE 3
    END,
    last_activity_at = now(),
    updated_at = now()
  WHERE id = p_prospect_id;
  
  RETURN v_final_score;
END;
$function$;

-- Also fix the calculate_ai_prospect_lead_score function
CREATE OR REPLACE FUNCTION public.calculate_ai_prospect_lead_score(p_prospect_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_base_score INTEGER := 0;
  v_intent_score INTEGER := 0;
  v_firmographic_score INTEGER := 0;
  v_engagement_score INTEGER := 0;
  v_freshness_penalty INTEGER := 0;
  v_final_score INTEGER;
  v_prospect RECORD;
  v_intent_count INTEGER;
  v_high_intent_count INTEGER;
BEGIN
  SELECT * INTO v_prospect FROM public.ai_prospects WHERE id = p_prospect_id;
  
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  
  -- Base score for data completeness (0-20)
  v_base_score := 0;
  IF v_prospect.company_name IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.website IS NOT NULL THEN v_base_score := v_base_score + 3; END IF;
  IF v_prospect.industry IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.primary_contact_email IS NOT NULL THEN v_base_score := v_base_score + 5; END IF;
  IF v_prospect.primary_contact_phone IS NOT NULL THEN v_base_score := v_base_score + 3; END IF;
  IF v_prospect.employee_size_label IS NOT NULL THEN v_base_score := v_base_score + 2; END IF;
  IF v_prospect.ai_research_summary IS NOT NULL THEN v_base_score := v_base_score + 3; END IF;
  
  -- Intent score from signals (0-40)
  SELECT COUNT(*), COUNT(*) FILTER (WHERE strength > 70)
  INTO v_intent_count, v_high_intent_count
  FROM public.ai_prospect_intent_signals
  WHERE prospect_id = p_prospect_id AND is_active = true;
  
  v_intent_score := LEAST(v_intent_count * 5, 20) + LEAST(v_high_intent_count * 10, 20);
  
  -- Firmographic score (0-20)
  IF v_prospect.employee_size_min >= 50 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.employee_size_min >= 200 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.revenue_range_min >= 1000000 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  IF v_prospect.revenue_range_min >= 10000000 THEN v_firmographic_score := v_firmographic_score + 5; END IF;
  
  -- Engagement score from outreach (0-20)
  SELECT 
    COALESCE(SUM(CASE 
      WHEN status = 'replied' THEN 20
      WHEN status = 'opened' THEN 10
      WHEN status = 'delivered' THEN 5
      ELSE 0
    END), 0)
  INTO v_engagement_score
  FROM public.ai_prospect_outreach
  WHERE prospect_id = p_prospect_id;
  v_engagement_score := LEAST(v_engagement_score, 20);
  
  -- Freshness penalty
  IF v_prospect.last_enriched_at IS NOT NULL THEN
    IF v_prospect.last_enriched_at < now() - INTERVAL '90 days' THEN
      v_freshness_penalty := 10;
    ELSIF v_prospect.last_enriched_at < now() - INTERVAL '60 days' THEN
      v_freshness_penalty := 5;
    END IF;
  END IF;
  
  -- Calculate final score
  v_final_score := v_base_score + v_intent_score + v_firmographic_score + v_engagement_score - v_freshness_penalty;
  v_final_score := GREATEST(0, LEAST(100, v_final_score));
  
  -- Update prospect with new score and classification (using proper type casting)
  UPDATE public.ai_prospects
  SET 
    lead_score = v_final_score,
    lead_classification = CASE
      WHEN v_final_score >= 70 THEN 'hot'::lead_classification
      WHEN v_final_score >= 40 THEN 'warm'::lead_classification
      ELSE 'cold'::lead_classification
    END,
    conversion_probability = (v_final_score * 0.8)::NUMERIC(5,2),
    intent_level = CASE
      WHEN v_high_intent_count >= 2 THEN 'high'::intent_level
      WHEN v_intent_count >= 2 THEN 'medium'::intent_level
      ELSE 'low'::intent_level
    END,
    updated_at = now()
  WHERE id = p_prospect_id;
  
  RETURN v_final_score;
END;
$function$;