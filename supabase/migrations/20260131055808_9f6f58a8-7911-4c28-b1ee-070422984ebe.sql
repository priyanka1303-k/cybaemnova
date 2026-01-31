-- =====================================================
-- CYBAEM AI: B2B PROSPECTING & SALES INTELLIGENCE
-- Database Schema for AI-Driven Revenue Intelligence
-- =====================================================

-- Enum for prospect status
CREATE TYPE public.ai_prospect_status AS ENUM (
  'new', 'enriching', 'enriched', 'contacted', 'qualified', 'converted', 'disqualified', 'stale'
);

-- Enum for intent level
CREATE TYPE public.intent_level AS ENUM ('low', 'medium', 'high');

-- Enum for intent type
CREATE TYPE public.intent_type AS ENUM ('hiring', 'tech_adoption', 'expansion', 'cost_saving', 'vendor_change', 'funding', 'general');

-- Enum for lead score classification
CREATE TYPE public.lead_classification AS ENUM ('cold', 'warm', 'hot');

-- Enum for data source
CREATE TYPE public.prospect_data_source AS ENUM ('manual_import', 'web_search', 'api_enrichment', 'ai_discovery');

-- Enum for enrichment status
CREATE TYPE public.enrichment_status AS ENUM ('pending', 'in_progress', 'completed', 'failed', 'stale');

-- =====================================================
-- TABLE: ai_prospects (Core Prospect Entity)
-- =====================================================
CREATE TABLE public.ai_prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  
  -- Company Information
  company_name TEXT NOT NULL,
  website TEXT,
  industry TEXT,
  sub_industry TEXT,
  country TEXT DEFAULT 'India',
  city TEXT,
  address TEXT,
  
  -- Firmographics (AI-estimated)
  employee_size_min INTEGER,
  employee_size_max INTEGER,
  employee_size_label TEXT, -- e.g., '10-50', '50-200'
  revenue_range_min NUMERIC(15,2),
  revenue_range_max NUMERIC(15,2),
  revenue_range_label TEXT, -- e.g., '$1M-$5M'
  founding_year INTEGER,
  company_type TEXT, -- 'private', 'public', 'startup', 'enterprise'
  
  -- Decision Maker Information
  primary_contact_name TEXT,
  primary_contact_title TEXT,
  primary_contact_email TEXT,
  primary_contact_phone TEXT,
  primary_contact_linkedin TEXT,
  decision_maker_roles JSONB DEFAULT '[]', -- Array of detected roles
  
  -- Tech & Business Signals
  tech_stack JSONB DEFAULT '[]', -- Detected technologies
  business_keywords JSONB DEFAULT '[]',
  social_presence JSONB DEFAULT '{}', -- LinkedIn, Twitter handles
  
  -- AI-Generated Insights
  ai_research_summary TEXT,
  ai_business_challenges JSONB DEFAULT '[]',
  ai_growth_focus_areas JSONB DEFAULT '[]',
  ai_likely_service_needs JSONB DEFAULT '[]',
  ai_sales_talking_points JSONB DEFAULT '[]',
  
  -- Scoring & Classification
  lead_score INTEGER DEFAULT 0 CHECK (lead_score >= 0 AND lead_score <= 100),
  lead_classification lead_classification DEFAULT 'cold',
  conversion_probability NUMERIC(5,2) DEFAULT 0,
  intent_level intent_level DEFAULT 'low',
  
  -- Data Management
  status ai_prospect_status DEFAULT 'new',
  data_source prospect_data_source DEFAULT 'manual_import',
  source_details TEXT, -- e.g., 'Imported from contacts.csv'
  data_freshness_score INTEGER DEFAULT 100,
  last_enriched_at TIMESTAMPTZ,
  next_refresh_at TIMESTAMPTZ,
  is_verified BOOLEAN DEFAULT false,
  is_duplicate BOOLEAN DEFAULT false,
  duplicate_of_id UUID REFERENCES public.ai_prospects(id),
  
  -- Assignment & Ownership
  assigned_to UUID REFERENCES public.profiles(id),
  assigned_at TIMESTAMPTZ,
  
  -- Conversion Tracking
  converted_lead_id UUID REFERENCES public.leads(id),
  converted_at TIMESTAMPTZ,
  
  -- Audit
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_intent_signals (Buying Intent)
-- =====================================================
CREATE TABLE public.ai_prospect_intent_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  
  -- Signal Details
  signal_type intent_type NOT NULL,
  signal_title TEXT NOT NULL,
  signal_description TEXT,
  signal_source TEXT, -- Where detected: 'job_portal', 'news', 'linkedin', 'website'
  signal_url TEXT,
  
  -- Scoring
  strength INTEGER DEFAULT 50 CHECK (strength >= 0 AND strength <= 100),
  confidence_score NUMERIC(5,2) DEFAULT 50,
  
  -- Timing
  detected_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '30 days'),
  is_active BOOLEAN DEFAULT true,
  
  -- Metadata
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_events (Business Events)
-- =====================================================
CREATE TABLE public.ai_prospect_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  
  -- Event Details
  event_type TEXT NOT NULL, -- 'funding', 'acquisition', 'leadership_change', 'partnership', 'announcement'
  event_title TEXT NOT NULL,
  event_description TEXT,
  event_date DATE,
  event_source TEXT,
  event_url TEXT,
  
  -- Impact on Scoring
  score_impact INTEGER DEFAULT 0, -- Positive or negative impact
  
  -- Metadata
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_enrichment_logs (Enrichment History)
-- =====================================================
CREATE TABLE public.ai_prospect_enrichment_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  
  -- Enrichment Details
  enrichment_source TEXT NOT NULL, -- 'lovable_ai', 'perplexity', 'clearbit', 'apollo', 'manual'
  enrichment_type TEXT NOT NULL, -- 'company_info', 'contact_info', 'intent_signals', 'research_summary'
  status enrichment_status DEFAULT 'pending',
  
  -- Data Changes
  fields_updated JSONB DEFAULT '[]',
  old_values JSONB,
  new_values JSONB,
  
  -- Error Handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  -- Timing
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  
  -- Metadata
  request_payload JSONB,
  response_payload JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_segments (Saved Filters)
-- =====================================================
CREATE TABLE public.ai_prospect_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  
  -- Segment Details
  segment_name TEXT NOT NULL,
  description TEXT,
  filter_criteria JSONB NOT NULL DEFAULT '{}',
  
  -- Sharing
  is_shared BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.profiles(id),
  
  -- Stats (cached)
  prospect_count INTEGER DEFAULT 0,
  last_calculated_at TIMESTAMPTZ,
  
  -- Audit
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_outreach (Multi-Channel Campaigns)
-- =====================================================
CREATE TABLE public.ai_prospect_outreach (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id) ON DELETE CASCADE,
  
  -- Outreach Details
  channel TEXT NOT NULL, -- 'email', 'whatsapp', 'linkedin'
  outreach_type TEXT NOT NULL, -- 'initial', 'follow_up_1', 'follow_up_2', etc.
  sequence_step INTEGER DEFAULT 1,
  
  -- Content
  subject TEXT,
  message_content TEXT NOT NULL,
  ai_personalization_used BOOLEAN DEFAULT false,
  ai_generated_content JSONB, -- Store AI suggestions
  
  -- Status
  status TEXT DEFAULT 'scheduled', -- 'scheduled', 'sent', 'delivered', 'opened', 'replied', 'bounced', 'failed'
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  
  -- Tracking
  external_message_id TEXT,
  delivery_status_details JSONB,
  
  -- Metadata
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: ai_prospect_api_configs (Third-Party API Keys)
-- =====================================================
CREATE TABLE public.ai_prospect_api_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  
  -- API Configuration
  provider TEXT NOT NULL, -- 'clearbit', 'apollo', 'perplexity', 'hunter'
  is_enabled BOOLEAN DEFAULT false,
  api_key_configured BOOLEAN DEFAULT false,
  
  -- Settings
  settings JSONB DEFAULT '{}',
  daily_limit INTEGER,
  monthly_limit INTEGER,
  credits_used_today INTEGER DEFAULT 0,
  credits_used_month INTEGER DEFAULT 0,
  
  -- Status
  last_used_at TIMESTAMPTZ,
  last_error TEXT,
  
  -- Audit
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(tenant_id, provider)
);

-- =====================================================
-- INDEXES for Performance
-- =====================================================
CREATE INDEX idx_ai_prospects_tenant ON public.ai_prospects(tenant_id);
CREATE INDEX idx_ai_prospects_status ON public.ai_prospects(status);
CREATE INDEX idx_ai_prospects_lead_score ON public.ai_prospects(lead_score DESC);
CREATE INDEX idx_ai_prospects_intent_level ON public.ai_prospects(intent_level);
CREATE INDEX idx_ai_prospects_classification ON public.ai_prospects(lead_classification);
CREATE INDEX idx_ai_prospects_assigned_to ON public.ai_prospects(assigned_to);
CREATE INDEX idx_ai_prospects_industry ON public.ai_prospects(industry);
CREATE INDEX idx_ai_prospects_country_city ON public.ai_prospects(country, city);
CREATE INDEX idx_ai_prospects_company_name ON public.ai_prospects USING gin(to_tsvector('english', company_name));

CREATE INDEX idx_intent_signals_prospect ON public.ai_prospect_intent_signals(prospect_id);
CREATE INDEX idx_intent_signals_active ON public.ai_prospect_intent_signals(is_active, expires_at);
CREATE INDEX idx_prospect_events_prospect ON public.ai_prospect_events(prospect_id);
CREATE INDEX idx_enrichment_logs_prospect ON public.ai_prospect_enrichment_logs(prospect_id);
CREATE INDEX idx_outreach_prospect ON public.ai_prospect_outreach(prospect_id);
CREATE INDEX idx_outreach_status ON public.ai_prospect_outreach(status, scheduled_at);

-- =====================================================
-- RLS Policies
-- =====================================================
ALTER TABLE public.ai_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_intent_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_enrichment_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_outreach ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospect_api_configs ENABLE ROW LEVEL SECURITY;

-- AI Prospects RLS
CREATE POLICY "Users can view prospects in their tenant" ON public.ai_prospects
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert prospects in their tenant" ON public.ai_prospects
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can update prospects in their tenant" ON public.ai_prospects
  FOR UPDATE TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can delete prospects" ON public.ai_prospects
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Intent Signals RLS
CREATE POLICY "Users can view intent signals in their tenant" ON public.ai_prospect_intent_signals
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage intent signals" ON public.ai_prospect_intent_signals
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Events RLS
CREATE POLICY "Users can view events in their tenant" ON public.ai_prospect_events
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage events" ON public.ai_prospect_events
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Enrichment Logs RLS
CREATE POLICY "Users can view enrichment logs in their tenant" ON public.ai_prospect_enrichment_logs
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage enrichment logs" ON public.ai_prospect_enrichment_logs
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Segments RLS
CREATE POLICY "Users can view segments in their tenant" ON public.ai_prospect_segments
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage their own segments" ON public.ai_prospect_segments
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id) AND (created_by = auth.uid() OR is_shared = true));

-- Outreach RLS
CREATE POLICY "Users can view outreach in their tenant" ON public.ai_prospect_outreach
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage outreach" ON public.ai_prospect_outreach
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- API Configs RLS (Admin only)
CREATE POLICY "Admins can view API configs" ON public.ai_prospect_api_configs
  FOR SELECT TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id) AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage API configs" ON public.ai_prospect_api_configs
  FOR ALL TO authenticated
  USING (public.has_tenant_access(auth.uid(), tenant_id) AND public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- Trigger: Auto-update updated_at
-- =====================================================
CREATE TRIGGER update_ai_prospects_updated_at
  BEFORE UPDATE ON public.ai_prospects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_prospect_segments_updated_at
  BEFORE UPDATE ON public.ai_prospect_segments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_prospect_outreach_updated_at
  BEFORE UPDATE ON public.ai_prospect_outreach
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_prospect_api_configs_updated_at
  BEFORE UPDATE ON public.ai_prospect_api_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- Function: Calculate Dynamic Lead Score
-- =====================================================
CREATE OR REPLACE FUNCTION public.calculate_ai_prospect_lead_score(p_prospect_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  -- Get prospect data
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
  
  -- Freshness penalty (reduce score for stale data)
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
  
  -- Update prospect with new score and classification
  UPDATE public.ai_prospects
  SET 
    lead_score = v_final_score,
    lead_classification = CASE
      WHEN v_final_score >= 70 THEN 'hot'
      WHEN v_final_score >= 40 THEN 'warm'
      ELSE 'cold'
    END,
    conversion_probability = (v_final_score * 0.8)::NUMERIC(5,2),
    intent_level = CASE
      WHEN v_high_intent_count >= 2 THEN 'high'
      WHEN v_intent_count >= 2 THEN 'medium'
      ELSE 'low'
    END,
    updated_at = now()
  WHERE id = p_prospect_id;
  
  RETURN v_final_score;
END;
$$;

-- =====================================================
-- Trigger: Auto-recalculate score on signal change
-- =====================================================
CREATE OR REPLACE FUNCTION public.trigger_recalculate_prospect_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.calculate_ai_prospect_lead_score(COALESCE(NEW.prospect_id, OLD.prospect_id));
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER recalculate_score_on_signal_change
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_prospect_intent_signals
  FOR EACH ROW EXECUTE FUNCTION public.trigger_recalculate_prospect_score();

CREATE TRIGGER recalculate_score_on_outreach_change
  AFTER INSERT OR UPDATE ON public.ai_prospect_outreach
  FOR EACH ROW EXECUTE FUNCTION public.trigger_recalculate_prospect_score();