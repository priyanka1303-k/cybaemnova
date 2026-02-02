-- =========================================
-- AI PROSPECT INTELLIGENCE SCHEMA EXPANSION
-- =========================================

-- ============================================
-- TABLE 1: AI Search History & Natural Language Queries
-- ============================================
CREATE TABLE public.ai_prospect_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  natural_query TEXT NOT NULL,
  parsed_filters JSONB NOT NULL DEFAULT '{}',
  result_count INTEGER DEFAULT 0,
  ai_explanation TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_prospect_search_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own search history" ON public.ai_prospect_search_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own search history" ON public.ai_prospect_search_history FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- TABLE 2: Company Lookalikes
-- ============================================
CREATE TABLE public.ai_prospect_lookalikes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  source_prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  source_client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  target_prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  similarity_score INTEGER NOT NULL CHECK (similarity_score >= 0 AND similarity_score <= 100),
  similarity_reasons JSONB DEFAULT '[]',
  matching_factors JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '30 days'),
  is_active BOOLEAN DEFAULT true
);

ALTER TABLE public.ai_prospect_lookalikes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for lookalikes" ON public.ai_prospect_lookalikes FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_lookalikes_source_prospect ON public.ai_prospect_lookalikes(source_prospect_id);
CREATE INDEX idx_lookalikes_source_client ON public.ai_prospect_lookalikes(source_client_id);
CREATE INDEX idx_lookalikes_target ON public.ai_prospect_lookalikes(target_prospect_id);

-- ============================================
-- TABLE 3: AI Research Jobs (Deep Research Agent)
-- ============================================
CREATE TYPE public.research_job_status AS ENUM ('queued', 'processing', 'completed', 'failed');
CREATE TYPE public.research_depth AS ENUM ('quick', 'deep');

CREATE TABLE public.ai_research_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE NOT NULL,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  research_depth research_depth DEFAULT 'quick',
  status research_job_status DEFAULT 'queued',
  progress_percent INTEGER DEFAULT 0,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  research_output JSONB DEFAULT '{}',
  website_analysis JSONB DEFAULT '{}',
  job_analysis JSONB DEFAULT '{}',
  news_analysis JSONB DEFAULT '{}',
  pain_points_detected JSONB DEFAULT '[]',
  service_recommendations JSONB DEFAULT '[]',
  outreach_pitch TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_research_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for research jobs" ON public.ai_research_jobs FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_research_jobs_prospect ON public.ai_research_jobs(prospect_id);
CREATE INDEX idx_research_jobs_status ON public.ai_research_jobs(status);

-- ============================================
-- TABLE 4: Job Change Signals (Decision Maker Movements)
-- ============================================
CREATE TABLE public.ai_prospect_job_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  person_name TEXT NOT NULL,
  person_linkedin_url TEXT,
  previous_company TEXT,
  previous_role TEXT,
  new_company TEXT NOT NULL,
  new_role TEXT NOT NULL,
  change_type TEXT CHECK (change_type IN ('new_hire', 'promotion', 'company_change', 'role_expansion')),
  is_decision_maker BOOLEAN DEFAULT false,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  signal_source TEXT,
  score_impact INTEGER DEFAULT 0,
  is_processed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_prospect_job_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for job changes" ON public.ai_prospect_job_changes FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_job_changes_prospect ON public.ai_prospect_job_changes(prospect_id);
CREATE INDEX idx_job_changes_unprocessed ON public.ai_prospect_job_changes(is_processed) WHERE is_processed = false;

-- ============================================
-- TABLE 5: Website Visitor Signals (B2B Privacy-Safe)
-- ============================================
CREATE TABLE public.ai_website_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE SET NULL,
  visitor_company_name TEXT,
  visitor_domain TEXT,
  ip_location JSONB DEFAULT '{}',
  page_url TEXT NOT NULL,
  page_type TEXT CHECK (page_type IN ('home', 'pricing', 'service', 'contact', 'blog', 'other')),
  visit_count INTEGER DEFAULT 1,
  total_time_seconds INTEGER DEFAULT 0,
  first_visit_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_visit_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  referrer_source TEXT,
  is_return_visitor BOOLEAN DEFAULT false,
  intent_score_boost INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_website_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for website visits" ON public.ai_website_visits FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_website_visits_prospect ON public.ai_website_visits(prospect_id);
CREATE INDEX idx_website_visits_domain ON public.ai_website_visits(visitor_domain);

-- ============================================
-- TABLE 6: Workflow Automation Definitions
-- ============================================
CREATE TYPE public.workflow_status AS ENUM ('draft', 'active', 'paused', 'archived');

CREATE TABLE public.ai_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  workflow_name TEXT NOT NULL,
  description TEXT,
  status workflow_status DEFAULT 'draft',
  trigger_type TEXT NOT NULL,
  trigger_config JSONB NOT NULL DEFAULT '{}',
  nodes JSONB NOT NULL DEFAULT '[]',
  edges JSONB NOT NULL DEFAULT '[]',
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  trigger_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_roles TEXT[] DEFAULT '{}',
  is_system_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_workflows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for workflows" ON public.ai_workflows FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

-- ============================================
-- TABLE 7: Workflow Execution Logs
-- ============================================
CREATE TYPE public.workflow_execution_status AS ENUM ('running', 'completed', 'failed', 'cancelled');

CREATE TABLE public.ai_workflow_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  workflow_id UUID REFERENCES public.ai_workflows(id) ON DELETE CASCADE NOT NULL,
  trigger_data JSONB NOT NULL DEFAULT '{}',
  entity_type TEXT,
  entity_id UUID,
  status workflow_execution_status DEFAULT 'running',
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  node_results JSONB DEFAULT '[]',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_workflow_executions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for workflow executions" ON public.ai_workflow_executions FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_workflow_executions_workflow ON public.ai_workflow_executions(workflow_id);
CREATE INDEX idx_workflow_executions_entity ON public.ai_workflow_executions(entity_type, entity_id);

-- ============================================
-- TABLE 8: Automated Sequences
-- ============================================
CREATE TYPE public.sequence_status AS ENUM ('active', 'paused', 'completed', 'stopped');

CREATE TABLE public.ai_outreach_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  sequence_name TEXT NOT NULL,
  sequence_type TEXT CHECK (sequence_type IN ('cold_outreach', 'warm_followup', 'hot_acceleration', 'reengagement')),
  description TEXT,
  steps JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_outreach_sequences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for sequences" ON public.ai_outreach_sequences FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE TABLE public.ai_sequence_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  sequence_id UUID REFERENCES public.ai_outreach_sequences(id) ON DELETE CASCADE NOT NULL,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE NOT NULL,
  enrolled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  current_step INTEGER DEFAULT 0,
  status sequence_status DEFAULT 'active',
  next_action_at TIMESTAMP WITH TIME ZONE,
  paused_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  reply_detected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(sequence_id, prospect_id)
);

ALTER TABLE public.ai_sequence_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for enrollments" ON public.ai_sequence_enrollments FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_enrollments_sequence ON public.ai_sequence_enrollments(sequence_id);
CREATE INDEX idx_enrollments_prospect ON public.ai_sequence_enrollments(prospect_id);
CREATE INDEX idx_enrollments_next_action ON public.ai_sequence_enrollments(next_action_at) WHERE status = 'active';

-- ============================================
-- TABLE 9: Form Abandonment Tracking
-- ============================================
CREATE TABLE public.ai_form_abandonments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE SET NULL,
  form_id TEXT NOT NULL,
  form_name TEXT,
  page_url TEXT,
  fields_filled JSONB DEFAULT '{}',
  abandoned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  recovery_attempted BOOLEAN DEFAULT false,
  recovery_email_sent_at TIMESTAMP WITH TIME ZONE,
  recovered BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_form_abandonments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for form abandonments" ON public.ai_form_abandonments FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

-- ============================================
-- TABLE 10: Multi-dimensional Lead Scoring History
-- ============================================
CREATE TABLE public.ai_prospect_score_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE NOT NULL,
  overall_score INTEGER NOT NULL,
  firmographic_score INTEGER DEFAULT 0,
  intent_score INTEGER DEFAULT 0,
  engagement_score INTEGER DEFAULT 0,
  urgency_score INTEGER DEFAULT 0,
  budget_likelihood INTEGER DEFAULT 0,
  confidence_percent INTEGER DEFAULT 0,
  score_breakdown JSONB DEFAULT '{}',
  score_reason TEXT,
  calculated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.ai_prospect_score_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for score history" ON public.ai_prospect_score_history FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE INDEX idx_score_history_prospect ON public.ai_prospect_score_history(prospect_id, calculated_at DESC);

-- ============================================
-- Add new columns to ai_prospects for enhanced scoring
-- ============================================
ALTER TABLE public.ai_prospects 
ADD COLUMN IF NOT EXISTS firmographic_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS intent_strength_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS urgency_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS budget_likelihood INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS score_confidence INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS hot_reason TEXT,
ADD COLUMN IF NOT EXISTS lookalike_source_id UUID,
ADD COLUMN IF NOT EXISTS last_research_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS website_visits_count INTEGER DEFAULT 0;

-- ============================================
-- Function: Find Similar Companies (Lookalikes)
-- ============================================
CREATE OR REPLACE FUNCTION public.find_lookalike_prospects(
  p_source_prospect_id UUID DEFAULT NULL,
  p_source_client_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  prospect_id UUID,
  company_name TEXT,
  similarity_score INTEGER,
  similarity_reasons JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_industry TEXT;
  v_employee_min INTEGER;
  v_employee_max INTEGER;
  v_tech_stack JSONB;
  v_country TEXT;
  v_tenant_id UUID;
BEGIN
  -- Get reference data from source
  IF p_source_prospect_id IS NOT NULL THEN
    SELECT industry, employee_size_min, employee_size_max, tech_stack, country, tenant_id
    INTO v_industry, v_employee_min, v_employee_max, v_tech_stack, v_country, v_tenant_id
    FROM public.ai_prospects WHERE id = p_source_prospect_id;
  ELSIF p_source_client_id IS NOT NULL THEN
    SELECT c.industry_id::text, null, null, '[]'::jsonb, null, c.tenant_id
    INTO v_industry, v_employee_min, v_employee_max, v_tech_stack, v_country, v_tenant_id
    FROM public.clients c WHERE id = p_source_client_id;
  ELSE
    RETURN;
  END IF;

  RETURN QUERY
  SELECT 
    ap.id as prospect_id,
    ap.company_name,
    (
      CASE WHEN ap.industry = v_industry THEN 30 ELSE 0 END +
      CASE WHEN ap.employee_size_min BETWEEN COALESCE(v_employee_min, 0) * 0.5 AND COALESCE(v_employee_max, 10000) * 1.5 THEN 25 ELSE 0 END +
      CASE WHEN ap.country = v_country THEN 15 ELSE 0 END +
      CASE WHEN ap.tech_stack ?| ARRAY(SELECT jsonb_array_elements_text(v_tech_stack)) THEN 20 ELSE 0 END +
      CASE WHEN ap.lead_classification = 'hot' THEN 10 ELSE 5 END
    )::INTEGER as similarity_score,
    jsonb_build_array(
      CASE WHEN ap.industry = v_industry THEN jsonb_build_object('factor', 'Same industry', 'weight', 30) END,
      CASE WHEN ap.employee_size_min BETWEEN COALESCE(v_employee_min, 0) * 0.5 AND COALESCE(v_employee_max, 10000) * 1.5 THEN jsonb_build_object('factor', 'Similar company size', 'weight', 25) END,
      CASE WHEN ap.country = v_country THEN jsonb_build_object('factor', 'Same region', 'weight', 15) END
    ) as similarity_reasons
  FROM public.ai_prospects ap
  WHERE ap.id != COALESCE(p_source_prospect_id, '00000000-0000-0000-0000-000000000000'::uuid)
    AND ap.tenant_id = v_tenant_id
    AND ap.status NOT IN ('converted', 'disqualified')
    AND ap.is_duplicate = false
  ORDER BY similarity_score DESC
  LIMIT p_limit;
END;
$$;

-- ============================================
-- Function: Parse Natural Language Search
-- ============================================
CREATE OR REPLACE FUNCTION public.parse_ai_search_query(p_query TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_filters JSONB := '{}';
  v_query_lower TEXT;
BEGIN
  v_query_lower := lower(p_query);
  
  -- Extract employee size patterns
  IF v_query_lower ~ '(\d+)\s*[-–to]\s*(\d+)\s*(employee|people|staff)' THEN
    v_filters := v_filters || jsonb_build_object('employeeSizeMin', (regexp_match(v_query_lower, '(\d+)\s*[-–to]'))[1]::int);
    v_filters := v_filters || jsonb_build_object('employeeSizeMax', (regexp_match(v_query_lower, '[-–to]\s*(\d+)'))[1]::int);
  END IF;
  
  -- Extract location patterns
  IF v_query_lower ~ 'in\s+(pune|mumbai|bangalore|delhi|hyderabad|chennai|india|usa|uk)' THEN
    v_filters := v_filters || jsonb_build_object('city', (regexp_match(v_query_lower, 'in\s+(\w+)'))[1]);
  END IF;
  
  -- Extract signal patterns
  IF v_query_lower ~ '(hiring|recruiting|job posting)' THEN
    v_filters := v_filters || jsonb_build_object('signalCategory', 'job_posting');
  END IF;
  IF v_query_lower ~ '(cloud|aws|azure|devops)' THEN
    v_filters := v_filters || jsonb_build_object('signalCategory', 'cloud_devops');
  END IF;
  IF v_query_lower ~ '(funded|funding|raised|investment)' THEN
    v_filters := v_filters || jsonb_build_object('signalCategory', 'funding');
  END IF;
  IF v_query_lower ~ '(security|cyber|compliance)' THEN
    v_filters := v_filters || jsonb_build_object('hasSecurityConcern', true);
  END IF;
  
  -- Extract classification patterns
  IF v_query_lower ~ 'hot\s*(lead|prospect)' THEN
    v_filters := v_filters || jsonb_build_object('leadClassification', 'hot');
  END IF;
  
  -- Extract industry patterns
  IF v_query_lower ~ '(startup|startups)' THEN
    v_filters := v_filters || jsonb_build_object('companyType', 'startup');
  END IF;
  IF v_query_lower ~ '(enterprise|corporate)' THEN
    v_filters := v_filters || jsonb_build_object('companyType', 'enterprise');
  END IF;
  
  RETURN v_filters;
END;
$$;

-- ============================================
-- Trigger: Auto-calculate multi-dimensional score
-- ============================================
CREATE OR REPLACE FUNCTION public.calculate_multidimensional_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  
  -- Intent scoring (from signals count)
  SELECT COALESCE(SUM(points_awarded), 0) INTO v_intent
  FROM public.ai_prospect_it_signals
  WHERE prospect_id = NEW.id AND is_active = true;
  v_intent := LEAST(v_intent, 100);
  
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
  
  -- Log score history
  INSERT INTO public.ai_prospect_score_history (
    tenant_id, prospect_id, overall_score, firmographic_score, intent_score,
    urgency_score, budget_likelihood, confidence_percent, score_reason
  ) VALUES (
    NEW.tenant_id, NEW.id, v_overall, v_firmographic, v_intent,
    v_urgency, v_budget, LEAST(v_confidence, 100), v_hot_reason
  );
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_calculate_multidim_score
BEFORE INSERT OR UPDATE OF lead_score, employee_size_min, employee_size_max, call_immediately
ON public.ai_prospects
FOR EACH ROW
EXECUTE FUNCTION public.calculate_multidimensional_score();

-- Grant access
GRANT ALL ON public.ai_prospect_search_history TO authenticated;
GRANT ALL ON public.ai_prospect_lookalikes TO authenticated;
GRANT ALL ON public.ai_research_jobs TO authenticated;
GRANT ALL ON public.ai_prospect_job_changes TO authenticated;
GRANT ALL ON public.ai_website_visits TO authenticated;
GRANT ALL ON public.ai_workflows TO authenticated;
GRANT ALL ON public.ai_workflow_executions TO authenticated;
GRANT ALL ON public.ai_outreach_sequences TO authenticated;
GRANT ALL ON public.ai_sequence_enrollments TO authenticated;
GRANT ALL ON public.ai_form_abandonments TO authenticated;
GRANT ALL ON public.ai_prospect_score_history TO authenticated;