
-- Create table for unified intent scoring configuration
CREATE TABLE IF NOT EXISTS public.intent_scoring_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  
  -- Signal weight configuration (must sum to 100)
  linkedin_weight INTEGER NOT NULL DEFAULT 40 CHECK (linkedin_weight >= 0 AND linkedin_weight <= 100),
  job_portal_weight INTEGER NOT NULL DEFAULT 35 CHECK (job_portal_weight >= 0 AND job_portal_weight <= 100),
  website_weight INTEGER NOT NULL DEFAULT 25 CHECK (website_weight >= 0 AND website_weight <= 100),
  
  -- Intent thresholds
  hot_threshold INTEGER NOT NULL DEFAULT 80 CHECK (hot_threshold >= 0 AND hot_threshold <= 100),
  warm_threshold INTEGER NOT NULL DEFAULT 50 CHECK (warm_threshold >= 0 AND warm_threshold <= 100),
  
  -- Sub-signal weights within categories
  linkedin_hiring_weight INTEGER DEFAULT 40,
  linkedin_growth_weight INTEGER DEFAULT 25,
  linkedin_role_change_weight INTEGER DEFAULT 20,
  linkedin_activity_weight INTEGER DEFAULT 15,
  
  job_it_manager_weight INTEGER DEFAULT 30,
  job_devops_weight INTEGER DEFAULT 25,
  job_cloud_weight INTEGER DEFAULT 25,
  job_security_weight INTEGER DEFAULT 20,
  
  website_service_page_weight INTEGER DEFAULT 30,
  website_pricing_weight INTEGER DEFAULT 35,
  website_frequency_weight INTEGER DEFAULT 20,
  website_form_abandon_weight INTEGER DEFAULT 15,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(tenant_id)
);

-- Create table for prospect unified intent scores
CREATE TABLE IF NOT EXISTS public.prospect_unified_intent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  
  -- Unified score
  unified_score INTEGER NOT NULL DEFAULT 0 CHECK (unified_score >= 0 AND unified_score <= 100),
  intent_level TEXT NOT NULL DEFAULT 'cold' CHECK (intent_level IN ('hot', 'warm', 'cold')),
  confidence_percent INTEGER DEFAULT 50 CHECK (confidence_percent >= 0 AND confidence_percent <= 100),
  
  -- Component scores
  linkedin_score INTEGER DEFAULT 0,
  job_portal_score INTEGER DEFAULT 0,
  website_score INTEGER DEFAULT 0,
  
  -- Top contributing signals (JSON array)
  top_signals JSONB DEFAULT '[]',
  
  -- Signal details
  linkedin_signals JSONB DEFAULT '{}',
  job_portal_signals JSONB DEFAULT '{}',
  website_signals JSONB DEFAULT '{}',
  
  -- Tracking
  last_signal_detected_at TIMESTAMPTZ,
  signals_count INTEGER DEFAULT 0,
  
  calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(prospect_id)
);

-- Create table for LinkedIn outreach sequences
CREATE TABLE IF NOT EXISTS public.linkedin_outreach_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE CASCADE NOT NULL,
  decision_maker_id UUID REFERENCES public.ai_prospect_decision_makers(id) ON DELETE SET NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  
  -- Sequence metadata
  target_name TEXT,
  target_title TEXT,
  target_linkedin_url TEXT,
  recommended_service TEXT,
  
  -- Tone setting
  tone TEXT NOT NULL DEFAULT 'friendly' CHECK (tone IN ('formal', 'friendly', 'direct')),
  
  -- Generated messages
  connection_request TEXT,
  day2_followup TEXT,
  day5_value_message TEXT,
  soft_pitch_message TEXT,
  
  -- AI context used
  intent_signals JSONB DEFAULT '[]',
  personalization_points JSONB DEFAULT '[]',
  
  -- Status
  status TEXT DEFAULT 'generated' CHECK (status IN ('generated', 'in_progress', 'completed', 'archived')),
  
  -- Tracking which messages were copied/used
  connection_copied_at TIMESTAMPTZ,
  day2_copied_at TIMESTAMPTZ,
  day5_copied_at TIMESTAMPTZ,
  pitch_copied_at TIMESTAMPTZ,
  
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create table for compliance audit
CREATE TABLE IF NOT EXISTS public.linkedin_compliance_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  
  -- Action details
  action_type TEXT NOT NULL,
  action_description TEXT,
  
  -- Data accessed
  data_source TEXT CHECK (data_source IN ('public_profile', 'user_authorized', 'chrome_extension', 'manual_input')),
  data_type TEXT,
  
  -- User info
  performed_by UUID,
  user_email TEXT,
  
  -- Compliance metadata
  consent_recorded BOOLEAN DEFAULT true,
  ip_address TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.intent_scoring_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_unified_intent ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_outreach_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_compliance_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies for intent_scoring_config
CREATE POLICY "Users can view their tenant config" ON public.intent_scoring_config
  FOR SELECT USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Admins can manage config" ON public.intent_scoring_config
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for prospect_unified_intent
CREATE POLICY "Users can view unified intent" ON public.prospect_unified_intent
  FOR SELECT USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "System can manage unified intent" ON public.prospect_unified_intent
  FOR ALL USING (true);

-- RLS Policies for linkedin_outreach_sequences
CREATE POLICY "Users can view outreach sequences" ON public.linkedin_outreach_sequences
  FOR SELECT USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can create outreach sequences" ON public.linkedin_outreach_sequences
  FOR INSERT WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can update their sequences" ON public.linkedin_outreach_sequences
  FOR UPDATE USING (created_by = auth.uid());

-- RLS Policies for compliance audit
CREATE POLICY "Admins can view compliance audit" ON public.linkedin_compliance_audit
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "System can insert audit" ON public.linkedin_compliance_audit
  FOR INSERT WITH CHECK (true);

-- Function to calculate unified intent score
CREATE OR REPLACE FUNCTION public.calculate_unified_intent_score(p_prospect_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
  v_config RECORD;
  v_linkedin_score INTEGER := 0;
  v_job_score INTEGER := 0;
  v_website_score INTEGER := 0;
  v_unified_score INTEGER := 0;
  v_intent_level TEXT;
  v_confidence INTEGER := 50;
  v_top_signals JSONB := '[]'::JSONB;
  v_signals_count INTEGER := 0;
  v_last_signal TIMESTAMPTZ;
  v_linkedin_signals JSONB := '{}'::JSONB;
  v_job_signals JSONB := '{}'::JSONB;
  v_website_signals JSONB := '{}'::JSONB;
BEGIN
  -- Get tenant_id from prospect
  SELECT tenant_id INTO v_tenant_id FROM ai_prospects WHERE id = p_prospect_id;
  
  -- Get scoring config (or use defaults)
  SELECT * INTO v_config FROM intent_scoring_config WHERE tenant_id = v_tenant_id;
  IF v_config IS NULL THEN
    v_config := ROW(
      gen_random_uuid(), v_tenant_id, 40, 35, 25, 80, 50,
      40, 25, 20, 15, 30, 25, 25, 20, 30, 35, 20, 15,
      now(), now()
    );
  END IF;
  
  -- Calculate LinkedIn signals score
  SELECT 
    COUNT(*) * 10,
    jsonb_agg(jsonb_build_object(
      'type', 'linkedin_job',
      'title', signal_title,
      'category', signal_category,
      'weight', COALESCE(points_awarded, 10)
    ))
  INTO v_linkedin_score, v_linkedin_signals
  FROM linkedin_job_signals
  WHERE prospect_id = p_prospect_id AND is_active = true;
  
  -- Add job change signals
  SELECT 
    v_linkedin_score + COUNT(*) * 15,
    COALESCE(MAX(detected_at), v_last_signal)
  INTO v_linkedin_score, v_last_signal
  FROM ai_prospect_job_changes
  WHERE prospect_id = p_prospect_id AND is_decision_maker = true;
  
  -- Cap LinkedIn score at 100
  v_linkedin_score := LEAST(v_linkedin_score, 100);
  v_signals_count := v_signals_count + COALESCE((SELECT COUNT(*) FROM linkedin_job_signals WHERE prospect_id = p_prospect_id), 0);
  
  -- Calculate IT signals score (job portal equivalent)
  SELECT 
    COALESCE(SUM(points_awarded), 0),
    jsonb_agg(jsonb_build_object(
      'type', 'it_signal',
      'title', signal_title,
      'category', signal_category,
      'weight', COALESCE(points_awarded, 10)
    )),
    MAX(detected_at)
  INTO v_job_score, v_job_signals, v_last_signal
  FROM ai_prospect_it_signals
  WHERE prospect_id = p_prospect_id AND is_active = true;
  
  v_job_score := LEAST(COALESCE(v_job_score, 0), 100);
  v_signals_count := v_signals_count + COALESCE((SELECT COUNT(*) FROM ai_prospect_it_signals WHERE prospect_id = p_prospect_id), 0);
  
  -- Calculate website/intent signals score
  SELECT 
    COALESCE(SUM(strength * 10), 0),
    jsonb_agg(jsonb_build_object(
      'type', 'intent_signal',
      'title', signal_title,
      'signal_type', signal_type,
      'weight', COALESCE(strength, 5) * 10
    )),
    MAX(detected_at)
  INTO v_website_score, v_website_signals, v_last_signal
  FROM ai_prospect_intent_signals
  WHERE prospect_id = p_prospect_id AND is_active = true;
  
  v_website_score := LEAST(COALESCE(v_website_score, 0), 100);
  v_signals_count := v_signals_count + COALESCE((SELECT COUNT(*) FROM ai_prospect_intent_signals WHERE prospect_id = p_prospect_id), 0);
  
  -- Calculate unified score using weights
  v_unified_score := ROUND(
    (v_linkedin_score * v_config.linkedin_weight / 100.0) +
    (v_job_score * v_config.job_portal_weight / 100.0) +
    (v_website_score * v_config.website_weight / 100.0)
  );
  
  -- Determine intent level
  IF v_unified_score >= v_config.hot_threshold THEN
    v_intent_level := 'hot';
  ELSIF v_unified_score >= v_config.warm_threshold THEN
    v_intent_level := 'warm';
  ELSE
    v_intent_level := 'cold';
  END IF;
  
  -- Calculate confidence based on signals count and recency
  v_confidence := LEAST(50 + (v_signals_count * 5), 95);
  IF v_last_signal IS NOT NULL AND v_last_signal > now() - interval '7 days' THEN
    v_confidence := LEAST(v_confidence + 10, 95);
  END IF;
  
  -- Build top signals array
  v_top_signals := (
    SELECT COALESCE(jsonb_agg(signal ORDER BY (signal->>'weight')::int DESC), '[]'::JSONB)
    FROM (
      SELECT jsonb_array_elements(COALESCE(v_linkedin_signals, '[]'::JSONB)) AS signal
      UNION ALL
      SELECT jsonb_array_elements(COALESCE(v_job_signals, '[]'::JSONB))
      UNION ALL
      SELECT jsonb_array_elements(COALESCE(v_website_signals, '[]'::JSONB))
    ) signals
    LIMIT 5
  );
  
  -- Upsert the unified intent record
  INSERT INTO prospect_unified_intent (
    prospect_id, tenant_id, unified_score, intent_level, confidence_percent,
    linkedin_score, job_portal_score, website_score, top_signals,
    linkedin_signals, job_portal_signals, website_signals,
    last_signal_detected_at, signals_count, calculated_at
  ) VALUES (
    p_prospect_id, v_tenant_id, v_unified_score, v_intent_level, v_confidence,
    v_linkedin_score, v_job_score, v_website_score, v_top_signals,
    COALESCE(v_linkedin_signals, '{}'::JSONB), COALESCE(v_job_signals, '{}'::JSONB), COALESCE(v_website_signals, '{}'::JSONB),
    v_last_signal, v_signals_count, now()
  )
  ON CONFLICT (prospect_id) DO UPDATE SET
    unified_score = EXCLUDED.unified_score,
    intent_level = EXCLUDED.intent_level,
    confidence_percent = EXCLUDED.confidence_percent,
    linkedin_score = EXCLUDED.linkedin_score,
    job_portal_score = EXCLUDED.job_portal_score,
    website_score = EXCLUDED.website_score,
    top_signals = EXCLUDED.top_signals,
    linkedin_signals = EXCLUDED.linkedin_signals,
    job_portal_signals = EXCLUDED.job_portal_signals,
    website_signals = EXCLUDED.website_signals,
    last_signal_detected_at = EXCLUDED.last_signal_detected_at,
    signals_count = EXCLUDED.signals_count,
    calculated_at = now(),
    updated_at = now();
  
  -- Also update the main prospect lead_score
  UPDATE ai_prospects SET
    lead_score = v_unified_score,
    intent_level = v_intent_level::intent_level,
    updated_at = now()
  WHERE id = p_prospect_id;
  
  RETURN jsonb_build_object(
    'unified_score', v_unified_score,
    'intent_level', v_intent_level,
    'confidence', v_confidence,
    'linkedin_score', v_linkedin_score,
    'job_portal_score', v_job_score,
    'website_score', v_website_score,
    'signals_count', v_signals_count,
    'top_signals', v_top_signals
  );
END;
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_prospect_unified_intent_score ON public.prospect_unified_intent(unified_score DESC);
CREATE INDEX IF NOT EXISTS idx_prospect_unified_intent_level ON public.prospect_unified_intent(intent_level);
CREATE INDEX IF NOT EXISTS idx_linkedin_outreach_prospect ON public.linkedin_outreach_sequences(prospect_id);
CREATE INDEX IF NOT EXISTS idx_linkedin_compliance_tenant ON public.linkedin_compliance_audit(tenant_id, created_at DESC);

-- Insert default scoring config if tenant exists
INSERT INTO public.intent_scoring_config (tenant_id)
SELECT DISTINCT tenant_id FROM public.profiles WHERE tenant_id IS NOT NULL
ON CONFLICT (tenant_id) DO NOTHING;
