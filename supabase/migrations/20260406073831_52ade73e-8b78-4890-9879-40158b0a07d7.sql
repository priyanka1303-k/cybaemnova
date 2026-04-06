
-- Email threads table for conversation grouping
CREATE TABLE public.email_threads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.tenants(id),
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  prospect_id UUID,
  subject TEXT NOT NULL,
  last_message_at TIMESTAMPTZ DEFAULT now(),
  message_count INT DEFAULT 1,
  is_replied BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Email sync accounts for Gmail/Outlook 2-way sync
CREATE TABLE public.email_sync_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.tenants(id),
  user_id UUID NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'microsoft')),
  email_address TEXT NOT NULL,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  sync_enabled BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMPTZ,
  last_sync_status TEXT DEFAULT 'never',
  sync_cursor TEXT,
  connection_status TEXT DEFAULT 'disconnected' CHECK (connection_status IN ('connected', 'disconnected', 'error', 'expired')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, provider, email_address)
);

-- Lead behavior scores table
CREATE TABLE public.lead_behavior_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.tenants(id),
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE NOT NULL,
  total_score INT DEFAULT 0,
  email_opens INT DEFAULT 0,
  link_clicks INT DEFAULT 0,
  replies_received INT DEFAULT 0,
  multiple_interactions INT DEFAULT 0,
  no_response_penalties INT DEFAULT 0,
  bounce_penalties INT DEFAULT 0,
  temperature TEXT DEFAULT 'cold' CHECK (temperature IN ('cold', 'warm', 'hot')),
  last_engagement_at TIMESTAMPTZ,
  auto_qualified BOOLEAN DEFAULT false,
  auto_qualified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(lead_id)
);

-- AI email reply suggestions cache
CREATE TABLE public.ai_email_suggestions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.tenants(id),
  email_id UUID,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  prospect_id UUID,
  user_id UUID NOT NULL,
  context_summary TEXT,
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  tone TEXT DEFAULT 'professional',
  status TEXT DEFAULT 'generated' CHECK (status IN ('generating', 'generated', 'used', 'dismissed')),
  used_suggestion_index INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_sync_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_behavior_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_email_suggestions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Authenticated users can manage email threads" ON public.email_threads FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Users manage own sync accounts" ON public.email_sync_accounts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Authenticated users can manage lead behavior scores" ON public.lead_behavior_scores FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Users manage own AI suggestions" ON public.ai_email_suggestions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Enable realtime for behavior scores
ALTER PUBLICATION supabase_realtime ADD TABLE public.lead_behavior_scores;
