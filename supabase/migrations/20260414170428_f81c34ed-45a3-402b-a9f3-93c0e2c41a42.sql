
CREATE TABLE public.linkedin_post_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  post_url TEXT,
  post_content TEXT NOT NULL,
  author_name TEXT,
  author_headline TEXT,
  post_timestamp TIMESTAMPTZ,
  is_lead BOOLEAN DEFAULT false,
  lead_score INTEGER DEFAULT 0,
  requirement_type TEXT,
  intent_summary TEXT,
  urgency TEXT DEFAULT 'Low',
  suggested_action TEXT DEFAULT 'Ignore',
  ai_comment TEXT,
  ai_dm_message TEXT,
  prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE SET NULL,
  prospect_name TEXT,
  status TEXT DEFAULT 'new',
  analyzed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.linkedin_post_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tenant analyses"
  ON public.linkedin_post_analyses FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create analyses for own tenant"
  ON public.linkedin_post_analyses FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update own tenant analyses"
  ON public.linkedin_post_analyses FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX idx_linkedin_analyses_tenant ON public.linkedin_post_analyses(tenant_id);
CREATE INDEX idx_linkedin_analyses_status ON public.linkedin_post_analyses(status);
CREATE INDEX idx_linkedin_analyses_lead_score ON public.linkedin_post_analyses(lead_score DESC);
