
-- API Orchestration Tables (no partial indexes)
CREATE TABLE IF NOT EXISTS public.api_request_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'GET',
  status_code INTEGER,
  response_time_ms INTEGER,
  request_payload JSONB,
  response_summary TEXT,
  error_message TEXT,
  ip_address TEXT,
  user_agent TEXT,
  plan_validated BOOLEAN DEFAULT false,
  role_validated BOOLEAN DEFAULT false,
  rate_limited BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.api_request_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "api logs tenant select" ON public.api_request_logs
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_api_request_logs_tc ON public.api_request_logs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_request_logs_te ON public.api_request_logs(tenant_id, endpoint);

CREATE TABLE IF NOT EXISTS public.background_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  job_type TEXT NOT NULL,
  job_key TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  payload JSONB NOT NULL DEFAULT '{}',
  result JSONB,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "background jobs tenant select" ON public.background_jobs
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "background jobs tenant insert" ON public.background_jobs
  FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_background_jobs_ts ON public.background_jobs(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_background_jobs_tt ON public.background_jobs(tenant_id, job_type);

CREATE TABLE IF NOT EXISTS public.webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  endpoint_url TEXT NOT NULL,
  signing_secret TEXT,
  events TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  custom_headers JSONB DEFAULT '{}',
  retry_count INTEGER NOT NULL DEFAULT 3,
  timeout_ms INTEGER NOT NULL DEFAULT 10000,
  last_triggered_at TIMESTAMPTZ,
  last_status TEXT,
  success_count INTEGER NOT NULL DEFAULT 0,
  failure_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.webhook_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "webhook subs tenant all" ON public.webhook_subscriptions
  FOR ALL USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_webhook_subs_ta ON public.webhook_subscriptions(tenant_id, is_active);

CREATE TABLE IF NOT EXISTS public.webhook_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  webhook_id UUID REFERENCES public.webhook_subscriptions(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB,
  response_status INTEGER,
  response_body TEXT,
  error_message TEXT,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.webhook_delivery_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "webhook delivery tenant select" ON public.webhook_delivery_logs
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_webhook_delivery_tc ON public.webhook_delivery_logs(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tenant_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  plan TEXT NOT NULL DEFAULT 'starter',
  api_rpm INTEGER NOT NULL DEFAULT 60,
  api_rpd INTEGER NOT NULL DEFAULT 10000,
  ai_rpm INTEGER NOT NULL DEFAULT 5,
  ai_tpm INTEGER NOT NULL DEFAULT 100000,
  api_today INTEGER NOT NULL DEFAULT 0,
  api_this_minute INTEGER NOT NULL DEFAULT 0,
  ai_this_minute INTEGER NOT NULL DEFAULT 0,
  ai_this_month INTEGER NOT NULL DEFAULT 0,
  max_webhooks INTEGER NOT NULL DEFAULT 3,
  max_bulk_records INTEGER NOT NULL DEFAULT 100,
  max_integrations INTEGER NOT NULL DEFAULT 3,
  minute_window_start TIMESTAMPTZ DEFAULT now(),
  day_window_start TIMESTAMPTZ DEFAULT now(),
  month_window_start TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenant_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rate limits tenant select" ON public.tenant_rate_limits
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

CREATE TABLE IF NOT EXISTS public.notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  channel TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  template_key TEXT,
  template_data JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'queued',
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  source_event TEXT,
  source_entity_type TEXT,
  source_entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif queue tenant select" ON public.notification_queue
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "notif queue tenant insert" ON public.notification_queue
  FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_notification_queue_ts ON public.notification_queue(tenant_id, status);

CREATE TABLE IF NOT EXISTS public.api_feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  feature_key TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  config JSONB DEFAULT '{}',
  enabled_for_roles TEXT[] DEFAULT '{}',
  required_plan TEXT NOT NULL DEFAULT 'starter',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, feature_key)
);
ALTER TABLE public.api_feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feature flags tenant select" ON public.api_feature_flags
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_api_feature_flags_tk ON public.api_feature_flags(tenant_id, feature_key);

CREATE TABLE IF NOT EXISTS public.bulk_operation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  operation_type TEXT NOT NULL,
  total_records INTEGER NOT NULL DEFAULT 0,
  processed_records INTEGER NOT NULL DEFAULT 0,
  success_records INTEGER NOT NULL DEFAULT 0,
  failed_records INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued',
  error_summary JSONB,
  job_id UUID REFERENCES public.background_jobs(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bulk_operation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bulk ops tenant select" ON public.bulk_operation_logs
  FOR SELECT USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "bulk ops tenant insert" ON public.bulk_operation_logs
  FOR INSERT WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE INDEX IF NOT EXISTS idx_bulk_ops_tc ON public.bulk_operation_logs(tenant_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_bg_jobs_upd') THEN
    CREATE TRIGGER trg_bg_jobs_upd BEFORE UPDATE ON public.background_jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_webhook_subs_upd') THEN
    CREATE TRIGGER trg_webhook_subs_upd BEFORE UPDATE ON public.webhook_subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_api_flags_upd') THEN
    CREATE TRIGGER trg_api_flags_upd BEFORE UPDATE ON public.api_feature_flags FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;
