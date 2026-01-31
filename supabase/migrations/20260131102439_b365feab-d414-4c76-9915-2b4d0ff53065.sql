-- =====================================================
-- CYBAEM AI: IT NEED DISCOVERY & SALES INTELLIGENCE
-- Enhanced schema for IT-specific prospect intelligence
-- =====================================================

-- 1. Add new IT-specific intent signal types
ALTER TYPE public.intent_type ADD VALUE IF NOT EXISTS 'cloud_devops';
ALTER TYPE public.intent_type ADD VALUE IF NOT EXISTS 'cybersecurity';
ALTER TYPE public.intent_type ADD VALUE IF NOT EXISTS 'it_manager_hiring';
ALTER TYPE public.intent_type ADD VALUE IF NOT EXISTS 'office_expansion';
ALTER TYPE public.intent_type ADD VALUE IF NOT EXISTS 'tech_migration';

-- 2. Add new columns to ai_prospects for enhanced IT intelligence
ALTER TABLE public.ai_prospects 
ADD COLUMN IF NOT EXISTS ai_it_needs_summary TEXT,
ADD COLUMN IF NOT EXISTS ai_recommended_services JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS ai_personalized_opener TEXT,
ADD COLUMN IF NOT EXISTS ai_email_template TEXT,
ADD COLUMN IF NOT EXISTS ai_whatsapp_template TEXT,
ADD COLUMN IF NOT EXISTS tech_keywords JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS detected_cloud_platform TEXT,
ADD COLUMN IF NOT EXISTS detected_cms TEXT,
ADD COLUMN IF NOT EXISTS has_security_concern BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS employee_growth_rate NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS is_outsourcing_friendly BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS priority_rank INTEGER,
ADD COLUMN IF NOT EXISTS call_immediately BOOLEAN DEFAULT false;

-- 3. Create decision_makers table for contact finder
CREATE TABLE IF NOT EXISTS public.ai_prospect_decision_makers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  role_category TEXT CHECK (role_category IN ('founder', 'cto', 'it_head', 'devops', 'operations', 'other')),
  email TEXT,
  phone TEXT,
  linkedin_url TEXT,
  email_confidence TEXT CHECK (email_confidence IN ('high', 'medium', 'low', 'unverified')),
  email_pattern_used TEXT,
  is_decision_maker BOOLEAN DEFAULT true,
  source TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Create IT signals tracking table for job postings and tech changes
CREATE TABLE IF NOT EXISTS public.ai_prospect_it_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  signal_category TEXT NOT NULL CHECK (signal_category IN (
    'job_posting', 'tech_adoption', 'funding', 'expansion', 'migration', 'security', 'hiring_burst'
  )),
  signal_title TEXT NOT NULL,
  signal_detail TEXT,
  source_url TEXT,
  source_platform TEXT, -- linkedin, indeed, naukri, crunchbase, etc.
  job_title TEXT, -- for job posting signals
  tech_stack_detected JSONB DEFAULT '[]'::jsonb,
  points_awarded INTEGER DEFAULT 0,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  raw_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Create saved filter segments table
CREATE TABLE IF NOT EXISTS public.ai_prospect_saved_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  created_by UUID REFERENCES public.profiles(id),
  filter_name TEXT NOT NULL,
  description TEXT,
  filter_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_shared BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. Enable RLS on new tables
ALTER TABLE public.ai_prospect_decision_makers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_it_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_saved_filters ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for decision makers
CREATE POLICY "Users can view decision makers in their tenant" ON public.ai_prospect_decision_makers
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert decision makers in their tenant" ON public.ai_prospect_decision_makers
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can update decision makers in their tenant" ON public.ai_prospect_decision_makers
  FOR UPDATE TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can delete decision makers in their tenant" ON public.ai_prospect_decision_makers
  FOR DELETE TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- 8. RLS Policies for IT signals
CREATE POLICY "Users can view IT signals in their tenant" ON public.ai_prospect_it_signals
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert IT signals in their tenant" ON public.ai_prospect_it_signals
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can update IT signals in their tenant" ON public.ai_prospect_it_signals
  FOR UPDATE TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can delete IT signals in their tenant" ON public.ai_prospect_it_signals
  FOR DELETE TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- 9. RLS Policies for saved filters
CREATE POLICY "Users can view shared or own filters" ON public.ai_prospect_saved_filters
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id) AND (is_shared = true OR created_by = auth.uid()));

CREATE POLICY "Users can insert own filters" ON public.ai_prospect_saved_filters
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id) AND created_by = auth.uid());

CREATE POLICY "Users can update own filters" ON public.ai_prospect_saved_filters
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Users can delete own filters" ON public.ai_prospect_saved_filters
  FOR DELETE TO authenticated
  USING (created_by = auth.uid());

-- 10. Set tenant_id triggers
CREATE TRIGGER set_tenant_id_decision_makers
  BEFORE INSERT ON public.ai_prospect_decision_makers
  FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_tenant_id_it_signals
  BEFORE INSERT ON public.ai_prospect_it_signals
  FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_tenant_id_saved_filters
  BEFORE INSERT ON public.ai_prospect_saved_filters
  FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

-- 11. Enhanced lead scoring function with IT-specific weights
CREATE OR REPLACE FUNCTION public.calculate_it_prospect_score(p_prospect_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  
  -- IT Signal scoring (0-50) - The most important factor
  FOR v_signal IN (
    SELECT signal_category, points_awarded, is_active
    FROM public.ai_prospect_it_signals
    WHERE prospect_id = p_prospect_id AND is_active = true
  ) LOOP
    v_it_signal_score := v_it_signal_score + COALESCE(v_signal.points_awarded, 10);
    
    -- Cloud/DevOps job = call immediately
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
      WHEN 'tech_migration' THEN v_intent_score := v_intent_score + 20;
      ELSE v_intent_score := v_intent_score + 5;
    END CASE;
  END LOOP;
  
  v_it_signal_score := LEAST(v_it_signal_score + v_intent_score, 50);
  
  -- Firmographic scoring (0-20)
  -- Primary target: 25-150 employees
  IF v_prospect.employee_size_min >= 25 AND v_prospect.employee_size_max <= 150 THEN
    v_firmographic_score := v_firmographic_score + 10;
  ELSIF v_prospect.employee_size_min >= 10 AND v_prospect.employee_size_max <= 250 THEN
    v_firmographic_score := v_firmographic_score + 5;
  END IF;
  
  -- Fast-growing startups bonus
  IF v_prospect.company_type = 'startup' AND v_prospect.employee_growth_rate > 20 THEN
    v_firmographic_score := v_firmographic_score + 5;
  END IF;
  
  -- India/outsourcing friendly bonus
  IF v_prospect.is_outsourcing_friendly = true THEN
    v_firmographic_score := v_firmographic_score + 5;
  END IF;
  
  -- Enterprise with expansion signals
  IF v_prospect.employee_size_min >= 200 THEN
    v_firmographic_score := v_firmographic_score + 3;
  END IF;
  
  -- Freshness penalty (0-10)
  IF v_prospect.last_enriched_at IS NOT NULL THEN
    IF v_prospect.last_enriched_at < now() - INTERVAL '60 days' THEN
      v_freshness_penalty := 10;
    ELSIF v_prospect.last_enriched_at < now() - INTERVAL '30 days' THEN
      v_freshness_penalty := 5;
    END IF;
  END IF;
  
  -- Calculate final score (0-100)
  v_final_score := v_base_score + v_it_signal_score + v_firmographic_score - v_freshness_penalty;
  v_final_score := GREATEST(0, LEAST(100, v_final_score));
  
  -- Update prospect with calculated values
  UPDATE public.ai_prospects
  SET 
    lead_score = v_final_score,
    lead_classification = CASE
      WHEN v_final_score >= 80 THEN 'hot'
      WHEN v_final_score >= 50 THEN 'warm'
      ELSE 'cold'
    END,
    conversion_probability = (v_final_score * 0.85)::NUMERIC(5,2),
    intent_level = CASE
      WHEN v_it_signal_score >= 35 THEN 'high'
      WHEN v_it_signal_score >= 15 THEN 'medium'
      ELSE 'low'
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
$$;

-- 12. Trigger to recalculate IT score when signals change
CREATE OR REPLACE FUNCTION public.trigger_recalculate_it_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.calculate_it_prospect_score(COALESCE(NEW.prospect_id, OLD.prospect_id));
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER recalc_score_on_it_signal
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_prospect_it_signals
  FOR EACH ROW EXECUTE FUNCTION public.trigger_recalculate_it_score();

CREATE TRIGGER recalc_score_on_decision_maker
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_prospect_decision_makers
  FOR EACH ROW EXECUTE FUNCTION public.trigger_recalculate_it_score();

-- 13. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_prospects_lead_score ON public.ai_prospects(lead_score DESC);
CREATE INDEX IF NOT EXISTS idx_ai_prospects_classification ON public.ai_prospects(lead_classification);
CREATE INDEX IF NOT EXISTS idx_ai_prospects_call_immediately ON public.ai_prospects(call_immediately) WHERE call_immediately = true;
CREATE INDEX IF NOT EXISTS idx_ai_prospects_employee_size ON public.ai_prospects(employee_size_min, employee_size_max);
CREATE INDEX IF NOT EXISTS idx_ai_it_signals_prospect ON public.ai_prospect_it_signals(prospect_id);
CREATE INDEX IF NOT EXISTS idx_ai_it_signals_category ON public.ai_prospect_it_signals(signal_category);
CREATE INDEX IF NOT EXISTS idx_ai_decision_makers_prospect ON public.ai_prospect_decision_makers(prospect_id);

-- 14. Add realtime for immediate updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_prospect_it_signals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_prospect_decision_makers;