
-- LinkedIn Integration Settings table
CREATE TABLE public.linkedin_integration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  is_enabled BOOLEAN DEFAULT true,
  company_fetch_enabled BOOLEAN DEFAULT true,
  job_signal_enabled BOOLEAN DEFAULT true,
  decision_maker_fetch_enabled BOOLEAN DEFAULT true,
  job_change_detection BOOLEAN DEFAULT true,
  daily_request_limit INTEGER DEFAULT 100,
  requests_per_minute INTEGER DEFAULT 10,
  allowed_roles TEXT[] DEFAULT ARRAY['admin', 'sales_executive', 'branch_manager'],
  compliance_disclaimer TEXT DEFAULT 'Cybaem uses publicly available LinkedIn data. No private data is accessed.',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id)
);

-- LinkedIn usage/rate limit tracking
CREATE TABLE public.linkedin_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL, -- 'company_fetch', 'job_fetch', 'profile_fetch', 'enrichment'
  linkedin_url TEXT,
  company_name TEXT,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  data_fetched JSONB,
  request_source TEXT DEFAULT 'extension', -- 'extension', 'manual', 'auto_enrichment'
  credits_used INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- LinkedIn job signals
CREATE TABLE public.linkedin_job_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  job_category TEXT, -- 'cloud_devops', 'cybersecurity', 'it_manager', 'engineering', 'other'
  job_url TEXT,
  job_location TEXT,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '30 days'),
  is_active BOOLEAN DEFAULT true,
  intent_weight INTEGER DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- LinkedIn decision makers
CREATE TABLE public.linkedin_decision_makers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  title TEXT NOT NULL,
  role_category TEXT, -- 'c_level', 'vp', 'director', 'manager', 'other'
  linkedin_url TEXT,
  company_name TEXT,
  is_primary_contact BOOLEAN DEFAULT false,
  last_verified_at TIMESTAMP WITH TIME ZONE,
  job_change_detected BOOLEAN DEFAULT false,
  previous_company TEXT,
  previous_title TEXT,
  job_change_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- LinkedIn company data cache (to avoid duplicate requests)
CREATE TABLE public.linkedin_company_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  linkedin_url TEXT NOT NULL,
  company_name TEXT,
  industry TEXT,
  location TEXT,
  employee_size_range TEXT,
  employee_count_min INTEGER,
  employee_count_max INTEGER,
  website TEXT,
  description TEXT,
  open_jobs_count INTEGER,
  specialties TEXT[],
  founded_year INTEGER,
  raw_data JSONB,
  fetched_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '7 days'),
  UNIQUE(tenant_id, linkedin_url)
);

-- Enable RLS
ALTER TABLE public.linkedin_integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_job_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_decision_makers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_company_cache ENABLE ROW LEVEL SECURITY;

-- RLS Policies for linkedin_integration_settings
CREATE POLICY "Users can view their tenant's LinkedIn settings"
ON public.linkedin_integration_settings FOR SELECT
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can manage LinkedIn settings"
ON public.linkedin_integration_settings FOR ALL
USING (public.has_tenant_access(auth.uid(), tenant_id) 
  AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- RLS Policies for linkedin_usage_logs
CREATE POLICY "Users can view their tenant's LinkedIn logs"
ON public.linkedin_usage_logs FOR SELECT
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert their own LinkedIn logs"
ON public.linkedin_usage_logs FOR INSERT
WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id) AND user_id = auth.uid());

-- RLS Policies for linkedin_job_signals
CREATE POLICY "Users can view their tenant's job signals"
ON public.linkedin_job_signals FOR SELECT
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage their tenant's job signals"
ON public.linkedin_job_signals FOR ALL
USING (public.has_tenant_access(auth.uid(), tenant_id));

-- RLS Policies for linkedin_decision_makers
CREATE POLICY "Users can view their tenant's decision makers"
ON public.linkedin_decision_makers FOR SELECT
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage their tenant's decision makers"
ON public.linkedin_decision_makers FOR ALL
USING (public.has_tenant_access(auth.uid(), tenant_id));

-- RLS Policies for linkedin_company_cache
CREATE POLICY "Users can view their tenant's company cache"
ON public.linkedin_company_cache FOR SELECT
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage their tenant's company cache"
ON public.linkedin_company_cache FOR ALL
USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Function to check LinkedIn rate limit
CREATE OR REPLACE FUNCTION public.check_linkedin_rate_limit(
  p_user_id UUID,
  p_tenant_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings RECORD;
  v_today_count INTEGER;
  v_minute_count INTEGER;
  v_minute_start TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get tenant settings
  SELECT * INTO v_settings 
  FROM public.linkedin_integration_settings 
  WHERE tenant_id = p_tenant_id;
  
  IF NOT FOUND THEN
    -- Use defaults
    v_settings := ROW(NULL, p_tenant_id, true, true, true, true, true, 100, 10);
  END IF;
  
  -- Check if enabled
  IF NOT COALESCE(v_settings.is_enabled, true) THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'LinkedIn integration disabled');
  END IF;
  
  -- Check daily limit
  SELECT COUNT(*) INTO v_today_count
  FROM public.linkedin_usage_logs
  WHERE user_id = p_user_id
    AND created_at >= CURRENT_DATE;
  
  IF v_today_count >= COALESCE(v_settings.daily_request_limit, 100) THEN
    RETURN jsonb_build_object(
      'allowed', false, 
      'reason', 'Daily LinkedIn request limit reached',
      'daily_used', v_today_count,
      'daily_limit', v_settings.daily_request_limit
    );
  END IF;
  
  -- Check per-minute limit
  v_minute_start := date_trunc('minute', now());
  SELECT COUNT(*) INTO v_minute_count
  FROM public.linkedin_usage_logs
  WHERE user_id = p_user_id
    AND created_at >= v_minute_start;
  
  IF v_minute_count >= COALESCE(v_settings.requests_per_minute, 10) THEN
    RETURN jsonb_build_object(
      'allowed', false, 
      'reason', 'Per-minute rate limit reached. Please wait.',
      'minute_used', v_minute_count,
      'minute_limit', v_settings.requests_per_minute
    );
  END IF;
  
  RETURN jsonb_build_object(
    'allowed', true,
    'daily_used', v_today_count,
    'daily_limit', COALESCE(v_settings.daily_request_limit, 100),
    'minute_used', v_minute_count,
    'minute_limit', COALESCE(v_settings.requests_per_minute, 10)
  );
END;
$$;

-- Function to process LinkedIn job signals and update prospect score
CREATE OR REPLACE FUNCTION public.process_linkedin_job_signal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category_weight INTEGER;
BEGIN
  -- Assign weights based on job category
  v_category_weight := CASE NEW.job_category
    WHEN 'cloud_devops' THEN 30
    WHEN 'cybersecurity' THEN 25
    WHEN 'it_manager' THEN 20
    WHEN 'engineering' THEN 15
    ELSE 10
  END;
  
  NEW.intent_weight := v_category_weight;
  
  -- Create intent signal for the prospect
  INSERT INTO public.ai_prospect_intent_signals (
    prospect_id,
    signal_type,
    signal_title,
    signal_description,
    signal_source,
    strength,
    is_active,
    tenant_id
  ) VALUES (
    NEW.prospect_id,
    CASE NEW.job_category
      WHEN 'cloud_devops' THEN 'cloud_devops'::intent_type
      WHEN 'cybersecurity' THEN 'tech_adoption'::intent_type
      WHEN 'it_manager' THEN 'hiring'::intent_type
      ELSE 'hiring'::intent_type
    END,
    'LinkedIn: Hiring ' || NEW.job_title,
    'Company is hiring for ' || NEW.job_title || ' role - indicates IT investment',
    'linkedin',
    v_category_weight,
    true,
    NEW.tenant_id
  ) ON CONFLICT DO NOTHING;
  
  -- Recalculate prospect score
  PERFORM public.calculate_it_prospect_score(NEW.prospect_id);
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_process_linkedin_job_signal
BEFORE INSERT ON public.linkedin_job_signals
FOR EACH ROW EXECUTE FUNCTION public.process_linkedin_job_signal();

-- Function to detect job changes
CREATE OR REPLACE FUNCTION public.process_linkedin_job_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.job_change_detected = true AND OLD.job_change_detected = false THEN
    -- Log the job change event
    INSERT INTO public.ai_prospect_job_changes (
      prospect_id,
      person_name,
      new_company,
      new_role,
      previous_company,
      previous_role,
      person_linkedin_url,
      is_decision_maker,
      change_type,
      signal_source,
      score_impact,
      tenant_id
    ) VALUES (
      NEW.prospect_id,
      NEW.full_name,
      NEW.company_name,
      NEW.title,
      NEW.previous_company,
      NEW.previous_title,
      NEW.linkedin_url,
      NEW.role_category IN ('c_level', 'vp', 'director'),
      CASE 
        WHEN NEW.role_category IN ('c_level', 'vp') THEN 'promotion'
        ELSE 'job_change'
      END,
      'linkedin',
      CASE 
        WHEN NEW.role_category IN ('c_level', 'vp') THEN 15
        WHEN NEW.role_category = 'director' THEN 10
        ELSE 5
      END,
      NEW.tenant_id
    );
    
    -- Boost prospect priority
    UPDATE public.ai_prospects
    SET 
      priority_rank = COALESCE(priority_rank, 50) + 10,
      updated_at = now()
    WHERE id = NEW.prospect_id;
    
    -- Recalculate score
    PERFORM public.calculate_it_prospect_score(NEW.prospect_id);
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_process_linkedin_job_change
AFTER UPDATE ON public.linkedin_decision_makers
FOR EACH ROW EXECUTE FUNCTION public.process_linkedin_job_change();

-- Add tenant_id trigger
CREATE TRIGGER set_linkedin_settings_tenant
BEFORE INSERT ON public.linkedin_integration_settings
FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_linkedin_logs_tenant
BEFORE INSERT ON public.linkedin_usage_logs
FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_linkedin_jobs_tenant
BEFORE INSERT ON public.linkedin_job_signals
FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_linkedin_dm_tenant
BEFORE INSERT ON public.linkedin_decision_makers
FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();

CREATE TRIGGER set_linkedin_cache_tenant
BEFORE INSERT ON public.linkedin_company_cache
FOR EACH ROW EXECUTE FUNCTION public.set_tenant_id_on_insert();
