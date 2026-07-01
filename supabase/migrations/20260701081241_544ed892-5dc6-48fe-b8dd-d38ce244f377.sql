
-- Enums
DO $$ BEGIN
  CREATE TYPE ad_platform AS ENUM ('google_ads','meta','linkedin','microsoft','x','tiktok','youtube');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ad_campaign_status AS ENUM ('draft','pending_review','active','paused','archived','ended','failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ad_campaign_type AS ENUM ('search','display','shopping','performance_max','video','demand_gen','app','lead_gen','awareness','traffic','conversions','engagement','messages','sales');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ad_keyword_match_type AS ENUM ('exact','phrase','broad','negative_exact','negative_phrase','negative_broad');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Helper: is caller marketing manager/admin (uses existing has_role infra if present, else falls back)
CREATE OR REPLACE FUNCTION public.can_manage_ads(_user uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = _user
      AND ur.role::text IN ('admin','tenant_admin','super_admin','marketing_admin','marketing_manager','campaign_manager','performance_marketer','founder')
  );
$$;

-- 1. ad_platform_connections
CREATE TABLE IF NOT EXISTS public.ad_platform_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  platform ad_platform NOT NULL,
  display_name text NOT NULL,
  external_account_id text,
  access_token text,
  refresh_token text,
  token_expires_at timestamptz,
  scopes text[],
  status text NOT NULL DEFAULT 'connected',
  last_sync_at timestamptz,
  last_sync_status text,
  last_sync_error text,
  connected_by uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_platform_connections TO authenticated;
GRANT ALL ON public.ad_platform_connections TO service_role;
ALTER TABLE public.ad_platform_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_conn tenant read" ON public.ad_platform_connections FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_conn manage" ON public.ad_platform_connections FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 2. ad_accounts
CREATE TABLE IF NOT EXISTS public.ad_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  connection_id uuid NOT NULL REFERENCES public.ad_platform_connections(id) ON DELETE CASCADE,
  platform ad_platform NOT NULL,
  external_account_id text NOT NULL,
  account_name text NOT NULL,
  currency_code text DEFAULT 'USD',
  timezone text,
  is_manager boolean NOT NULL DEFAULT false,
  parent_account_id uuid REFERENCES public.ad_accounts(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(connection_id, external_account_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_accounts TO authenticated;
GRANT ALL ON public.ad_accounts TO service_role;
ALTER TABLE public.ad_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_accounts tenant read" ON public.ad_accounts FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_accounts manage" ON public.ad_accounts FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 3. ad_campaigns
CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  account_id uuid REFERENCES public.ad_accounts(id) ON DELETE SET NULL,
  platform ad_platform NOT NULL DEFAULT 'google_ads',
  external_campaign_id text,
  name text NOT NULL,
  campaign_type ad_campaign_type NOT NULL DEFAULT 'search',
  status ad_campaign_status NOT NULL DEFAULT 'draft',
  objective text,
  bidding_strategy text,
  target_cpa numeric(14,2),
  target_roas numeric(8,2),
  daily_budget numeric(14,2),
  monthly_budget numeric(14,2),
  total_budget numeric(14,2),
  currency_code text DEFAULT 'USD',
  start_date date,
  end_date date,
  networks text[],
  languages text[],
  locations text[],
  devices text[],
  landing_page_url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  ai_health_score integer,
  ai_recommendations jsonb NOT NULL DEFAULT '[]'::jsonb,
  platform_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  updated_by uuid,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_tenant ON public.ad_campaigns(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_platform ON public.ad_campaigns(platform);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_status ON public.ad_campaigns(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_campaigns TO authenticated;
GRANT ALL ON public.ad_campaigns TO service_role;
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_campaigns tenant read" ON public.ad_campaigns FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_campaigns manage" ON public.ad_campaigns FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 4. ad_groups
CREATE TABLE IF NOT EXISTS public.ad_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  external_ad_group_id text,
  name text NOT NULL,
  status ad_campaign_status NOT NULL DEFAULT 'draft',
  default_bid numeric(14,2),
  target_audience jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_groups_campaign ON public.ad_groups(campaign_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_groups TO authenticated;
GRANT ALL ON public.ad_groups TO service_role;
ALTER TABLE public.ad_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_groups tenant read" ON public.ad_groups FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_groups manage" ON public.ad_groups FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 5. ad_keywords
CREATE TABLE IF NOT EXISTS public.ad_keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  ad_group_id uuid REFERENCES public.ad_groups(id) ON DELETE CASCADE,
  keyword text NOT NULL,
  match_type ad_keyword_match_type NOT NULL DEFAULT 'broad',
  is_negative boolean NOT NULL DEFAULT false,
  cpc_bid numeric(14,2),
  quality_score integer,
  estimated_cpc numeric(14,2),
  search_volume integer,
  competition text,
  status ad_campaign_status NOT NULL DEFAULT 'active',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_keywords_campaign ON public.ad_keywords(campaign_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_keywords TO authenticated;
GRANT ALL ON public.ad_keywords TO service_role;
ALTER TABLE public.ad_keywords ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_keywords tenant read" ON public.ad_keywords FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_keywords manage" ON public.ad_keywords FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 6. ad_creatives
CREATE TABLE IF NOT EXISTS public.ad_creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  ad_group_id uuid REFERENCES public.ad_groups(id) ON DELETE CASCADE,
  external_ad_id text,
  ad_format text NOT NULL DEFAULT 'responsive_search',
  headlines jsonb NOT NULL DEFAULT '[]'::jsonb,
  descriptions jsonb NOT NULL DEFAULT '[]'::jsonb,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  videos jsonb NOT NULL DEFAULT '[]'::jsonb,
  extensions jsonb NOT NULL DEFAULT '[]'::jsonb,
  final_url text,
  status ad_campaign_status NOT NULL DEFAULT 'draft',
  is_variant boolean NOT NULL DEFAULT false,
  variant_group text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_creatives_campaign ON public.ad_creatives(campaign_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_creatives TO authenticated;
GRANT ALL ON public.ad_creatives TO service_role;
ALTER TABLE public.ad_creatives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_creatives tenant read" ON public.ad_creatives FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_creatives manage" ON public.ad_creatives FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 7. ad_audiences
CREATE TABLE IF NOT EXISTS public.ad_audiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  name text NOT NULL,
  audience_type text NOT NULL DEFAULT 'custom',
  age_min integer,
  age_max integer,
  genders text[],
  income_brackets text[],
  interests jsonb NOT NULL DEFAULT '[]'::jsonb,
  remarketing_source text,
  customer_match_list text,
  lookalike_source uuid,
  definition jsonb NOT NULL DEFAULT '{}'::jsonb,
  estimated_size integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_audiences TO authenticated;
GRANT ALL ON public.ad_audiences TO service_role;
ALTER TABLE public.ad_audiences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_audiences tenant read" ON public.ad_audiences FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_audiences manage" ON public.ad_audiences FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 8. ad_conversions
CREATE TABLE IF NOT EXISTS public.ad_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid REFERENCES public.ad_campaigns(id) ON DELETE SET NULL,
  ad_group_id uuid REFERENCES public.ad_groups(id) ON DELETE SET NULL,
  keyword_id uuid REFERENCES public.ad_keywords(id) ON DELETE SET NULL,
  event_name text NOT NULL,
  event_type text NOT NULL DEFAULT 'lead',
  conversion_value numeric(14,2) DEFAULT 0,
  currency_code text DEFAULT 'USD',
  gclid text,
  fbclid text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  device text,
  location text,
  landing_page text,
  lead_id uuid,
  marketing_lead_id uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_conversions_campaign ON public.ad_conversions(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ad_conversions_occurred ON public.ad_conversions(occurred_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_conversions TO authenticated;
GRANT ALL ON public.ad_conversions TO service_role;
ALTER TABLE public.ad_conversions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_conversions tenant read" ON public.ad_conversions FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_conversions manage" ON public.ad_conversions FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 9. ad_daily_metrics
CREATE TABLE IF NOT EXISTS public.ad_daily_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  ad_group_id uuid REFERENCES public.ad_groups(id) ON DELETE CASCADE,
  keyword_id uuid REFERENCES public.ad_keywords(id) ON DELETE CASCADE,
  metric_date date NOT NULL,
  device text,
  location text,
  hour_of_day integer,
  impressions bigint NOT NULL DEFAULT 0,
  clicks bigint NOT NULL DEFAULT 0,
  conversions numeric(14,2) NOT NULL DEFAULT 0,
  spend numeric(14,2) NOT NULL DEFAULT 0,
  revenue numeric(14,2) NOT NULL DEFAULT 0,
  ctr numeric(8,4) GENERATED ALWAYS AS (CASE WHEN impressions > 0 THEN clicks::numeric / impressions ELSE 0 END) STORED,
  cpc numeric(14,4) GENERATED ALWAYS AS (CASE WHEN clicks > 0 THEN spend / clicks ELSE 0 END) STORED,
  cpa numeric(14,4) GENERATED ALWAYS AS (CASE WHEN conversions > 0 THEN spend / conversions ELSE 0 END) STORED,
  roas numeric(14,4) GENERATED ALWAYS AS (CASE WHEN spend > 0 THEN revenue / spend ELSE 0 END) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_daily_metrics_campaign_date ON public.ad_daily_metrics(campaign_id, metric_date DESC);
CREATE INDEX IF NOT EXISTS idx_ad_daily_metrics_tenant_date ON public.ad_daily_metrics(tenant_id, metric_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_daily_metrics TO authenticated;
GRANT ALL ON public.ad_daily_metrics TO service_role;
ALTER TABLE public.ad_daily_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_metrics tenant read" ON public.ad_daily_metrics FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_metrics manage" ON public.ad_daily_metrics FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- 10. ad_campaign_activity
CREATE TABLE IF NOT EXISTS public.ad_campaign_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  actor_id uuid,
  action text NOT NULL,
  description text,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ad_activity_campaign ON public.ad_campaign_activity(campaign_id, created_at DESC);
GRANT SELECT, INSERT ON public.ad_campaign_activity TO authenticated;
GRANT ALL ON public.ad_campaign_activity TO service_role;
ALTER TABLE public.ad_campaign_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_activity tenant read" ON public.ad_campaign_activity FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_activity insert" ON public.ad_campaign_activity FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 11. ad_budget_alerts
CREATE TABLE IF NOT EXISTS public.ad_budget_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  campaign_id uuid NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  alert_type text NOT NULL,
  threshold_pct numeric(6,2),
  current_pct numeric(6,2),
  is_acknowledged boolean NOT NULL DEFAULT false,
  acknowledged_by uuid,
  acknowledged_at timestamptz,
  message text,
  severity text NOT NULL DEFAULT 'info',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_budget_alerts TO authenticated;
GRANT ALL ON public.ad_budget_alerts TO service_role;
ALTER TABLE public.ad_budget_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ad_alerts tenant read" ON public.ad_budget_alerts FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "ad_alerts manage" ON public.ad_budget_alerts FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()) AND public.can_manage_ads(auth.uid()));

-- updated_at triggers
CREATE OR REPLACE FUNCTION public.tg_ad_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_ad_conn_updated ON public.ad_platform_connections;
CREATE TRIGGER trg_ad_conn_updated BEFORE UPDATE ON public.ad_platform_connections FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_accounts_updated ON public.ad_accounts;
CREATE TRIGGER trg_ad_accounts_updated BEFORE UPDATE ON public.ad_accounts FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_campaigns_updated ON public.ad_campaigns;
CREATE TRIGGER trg_ad_campaigns_updated BEFORE UPDATE ON public.ad_campaigns FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_groups_updated ON public.ad_groups;
CREATE TRIGGER trg_ad_groups_updated BEFORE UPDATE ON public.ad_groups FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_keywords_updated ON public.ad_keywords;
CREATE TRIGGER trg_ad_keywords_updated BEFORE UPDATE ON public.ad_keywords FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_creatives_updated ON public.ad_creatives;
CREATE TRIGGER trg_ad_creatives_updated BEFORE UPDATE ON public.ad_creatives FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_audiences_updated ON public.ad_audiences;
CREATE TRIGGER trg_ad_audiences_updated BEFORE UPDATE ON public.ad_audiences FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
DROP TRIGGER IF EXISTS trg_ad_metrics_updated ON public.ad_daily_metrics;
CREATE TRIGGER trg_ad_metrics_updated BEFORE UPDATE ON public.ad_daily_metrics FOR EACH ROW EXECUTE FUNCTION public.tg_ad_updated_at();
