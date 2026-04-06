
CREATE TABLE public.cloudflare_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  api_token_encrypted TEXT NOT NULL,
  zone_id TEXT,
  zone_name TEXT,
  domain_authentication_id UUID REFERENCES public.domain_authentications(id) ON DELETE SET NULL,
  connection_status TEXT DEFAULT 'pending' CHECK (connection_status IN ('pending','connected','failed','expired')),
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

ALTER TABLE public.cloudflare_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage cloudflare connections" ON public.cloudflare_connections FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.email_reputation_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  domain_id UUID REFERENCES public.domain_authentications(id) ON DELETE CASCADE,
  period_date DATE NOT NULL DEFAULT CURRENT_DATE,
  emails_sent INTEGER DEFAULT 0,
  emails_delivered INTEGER DEFAULT 0,
  emails_failed INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,
  open_rate NUMERIC(5,2) DEFAULT 0,
  click_rate NUMERIC(5,2) DEFAULT 0,
  reply_rate NUMERIC(5,2) DEFAULT 0,
  spam_complaints INTEGER DEFAULT 0,
  reputation_score INTEGER DEFAULT 100 CHECK (reputation_score >= 0 AND reputation_score <= 100),
  reputation_level TEXT DEFAULT 'excellent' CHECK (reputation_level IN ('excellent','good','risk','critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(domain_id, period_date)
);

ALTER TABLE public.email_reputation_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage email reputation stats" ON public.email_reputation_stats FOR ALL TO authenticated USING (true) WITH CHECK (true);
