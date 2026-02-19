
-- =====================================================
-- INTELLIGENCE PROSPECTS ENGINE
-- Apollo-style B2B prospecting with intent scoring
-- =====================================================

-- 1. Create intelligence_prospects table
CREATE TABLE IF NOT EXISTS public.intelligence_prospects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,

  -- Company Identity
  company_name TEXT NOT NULL,
  domain TEXT,
  website TEXT,
  industry TEXT,
  sub_industry TEXT,
  company_type TEXT,

  -- Location
  country TEXT,
  state TEXT,
  city TEXT,
  address TEXT,

  -- Size & Revenue
  employee_range TEXT,
  employee_count_min INTEGER,
  employee_count_max INTEGER,
  revenue_range TEXT,
  revenue_min NUMERIC,
  revenue_max NUMERIC,
  founding_year INTEGER,

  -- Tech Stack
  tech_stack JSONB DEFAULT '[]',
  detected_cms TEXT,
  detected_cloud TEXT,

  -- Intent & Scoring
  intent_score INTEGER DEFAULT 0 CHECK (intent_score >= 0 AND intent_score <= 100),
  intent_level TEXT DEFAULT 'COLD' CHECK (intent_level IN ('HOT', 'WARM', 'COLD')),
  intent_signals JSONB DEFAULT '[]',
  last_signal_date TIMESTAMPTZ,
  signal_decay_applied_at TIMESTAMPTZ,

  -- Buying Intelligence
  buying_probability INTEGER DEFAULT 0,
  account_heat INTEGER DEFAULT 0,
  ai_summary TEXT,
  ai_recommended_service TEXT,
  ai_cold_email TEXT,
  ai_linkedin_opener TEXT,
  ai_talking_points JSONB DEFAULT '[]',

  -- Contact
  primary_contact_name TEXT,
  primary_contact_title TEXT,
  primary_contact_email TEXT,
  primary_contact_phone TEXT,
  primary_contact_linkedin TEXT,

  -- Source & Status
  source TEXT DEFAULT 'ai_discovery' CHECK (source IN ('ai_discovery', 'manual', 'import', 'partner', 'api')),
  enrichment_status TEXT DEFAULT 'pending' CHECK (enrichment_status IN ('pending', 'enriched', 'failed', 'skipped')),
  discovery_criteria JSONB,

  -- Sales Workflow
  assigned_to UUID,
  watchlisted_by UUID[],
  ignored_by UUID[],
  converted_lead_id UUID,
  converted_at TIMESTAMPTZ,
  outreach_status TEXT DEFAULT 'none' CHECK (outreach_status IN ('none', 'emailed', 'called', 'linkedin', 'replied', 'meeting_set')),

  -- Metadata
  tags TEXT[],
  created_by_user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,

  -- Unique constraint: one company per domain per tenant
  CONSTRAINT uq_domain_tenant UNIQUE (domain, tenant_id)
);

-- 2. Create prospect_signals table (signal history)
CREATE TABLE IF NOT EXISTS public.prospect_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  prospect_id UUID NOT NULL REFERENCES public.intelligence_prospects(id) ON DELETE CASCADE,

  signal_type TEXT NOT NULL CHECK (signal_type IN (
    'devops_hiring', 'security_hiring', 'it_manager_hiring', 'cto_hiring',
    'funding_announcement', 'tech_migration', 'headcount_growth',
    'office_expansion', 'leadership_change', 'website_change',
    'cloud_adoption', 'aws_usage', 'azure_usage', 'security_concern'
  )),
  signal_title TEXT NOT NULL,
  signal_description TEXT,
  signal_strength INTEGER DEFAULT 0,
  score_impact INTEGER DEFAULT 0,
  source TEXT,
  source_url TEXT,
  raw_data JSONB,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create signal decay log table
CREATE TABLE IF NOT EXISTS public.prospect_intelligence_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  run_type TEXT NOT NULL,
  prospects_discovered INTEGER DEFAULT 0,
  prospects_updated INTEGER DEFAULT 0,
  duplicates_skipped INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  status TEXT DEFAULT 'success',
  criteria JSONB,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_intpros_tenant ON public.intelligence_prospects(tenant_id);
CREATE INDEX IF NOT EXISTS idx_intpros_domain ON public.intelligence_prospects(domain);
CREATE INDEX IF NOT EXISTS idx_intpros_intent_score ON public.intelligence_prospects(intent_score DESC);
CREATE INDEX IF NOT EXISTS idx_intpros_intent_level ON public.intelligence_prospects(intent_level);
CREATE INDEX IF NOT EXISTS idx_intpros_country ON public.intelligence_prospects(country);
CREATE INDEX IF NOT EXISTS idx_intpros_industry ON public.intelligence_prospects(industry);
CREATE INDEX IF NOT EXISTS idx_intpros_source ON public.intelligence_prospects(source);
CREATE INDEX IF NOT EXISTS idx_intpros_created ON public.intelligence_prospects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intpros_deleted ON public.intelligence_prospects(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_procsig_prospect ON public.prospect_signals(prospect_id);
CREATE INDEX IF NOT EXISTS idx_procsig_tenant ON public.prospect_signals(tenant_id);
CREATE INDEX IF NOT EXISTS idx_procsig_type ON public.prospect_signals(signal_type);
CREATE INDEX IF NOT EXISTS idx_procsig_detected ON public.prospect_signals(detected_at DESC);

-- 5. Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_intelligence_prospects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_intelligence_prospects_updated_at
BEFORE UPDATE ON public.intelligence_prospects
FOR EACH ROW
EXECUTE FUNCTION public.update_intelligence_prospects_updated_at();

-- 6. Auto-recalculate intent_level when intent_score changes
CREATE OR REPLACE FUNCTION public.sync_intent_level()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.intent_score >= 80 THEN
    NEW.intent_level := 'HOT';
  ELSIF NEW.intent_score >= 50 THEN
    NEW.intent_level := 'WARM';
  ELSE
    NEW.intent_level := 'COLD';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER sync_intent_level_trigger
BEFORE INSERT OR UPDATE OF intent_score ON public.intelligence_prospects
FOR EACH ROW
EXECUTE FUNCTION public.sync_intent_level();

-- 7. Enable RLS
ALTER TABLE public.intelligence_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_intelligence_logs ENABLE ROW LEVEL SECURITY;

-- 8. Helper function for tenant isolation
CREATE OR REPLACE FUNCTION public.get_current_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 9. RLS Policies for intelligence_prospects
CREATE POLICY "Tenant members can view intelligence_prospects"
ON public.intelligence_prospects FOR SELECT
USING (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can insert intelligence_prospects"
ON public.intelligence_prospects FOR INSERT
WITH CHECK (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can update intelligence_prospects"
ON public.intelligence_prospects FOR UPDATE
USING (tenant_id = public.get_current_tenant_id())
WITH CHECK (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can delete intelligence_prospects"
ON public.intelligence_prospects FOR DELETE
USING (tenant_id = public.get_current_tenant_id());

-- 10. RLS Policies for prospect_signals
CREATE POLICY "Tenant members can view prospect_signals"
ON public.prospect_signals FOR SELECT
USING (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can insert prospect_signals"
ON public.prospect_signals FOR INSERT
WITH CHECK (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can update prospect_signals"
ON public.prospect_signals FOR UPDATE
USING (tenant_id = public.get_current_tenant_id());

-- 11. RLS Policies for logs
CREATE POLICY "Tenant members can view intelligence_logs"
ON public.prospect_intelligence_logs FOR SELECT
USING (tenant_id = public.get_current_tenant_id());

CREATE POLICY "Tenant members can insert intelligence_logs"
ON public.prospect_intelligence_logs FOR INSERT
WITH CHECK (tenant_id = public.get_current_tenant_id());
