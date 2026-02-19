
-- =====================================================
-- ORCHESTRATION ENGINE - Add Missing Tables & Functions
-- =====================================================

-- 1. Add missing columns to api_request_logs
ALTER TABLE public.api_request_logs 
  ADD COLUMN IF NOT EXISTS ai_validated BOOLEAN DEFAULT false;

-- 2. Rate Limit Buckets (new)
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  bucket_key TEXT NOT NULL,
  tokens_remaining INT NOT NULL DEFAULT 100,
  max_tokens INT NOT NULL DEFAULT 100,
  refill_rate INT NOT NULL DEFAULT 10,
  last_refill_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, bucket_key)
);
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_rate_limit_tenant_key ON public.rate_limit_buckets(tenant_id, bucket_key);
CREATE POLICY "System manages rate limit buckets"
  ON public.rate_limit_buckets FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

-- 3. API Gateway Config per tenant (new)
CREATE TABLE IF NOT EXISTS public.api_gateway_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  requests_per_minute INT NOT NULL DEFAULT 60,
  requests_per_hour INT NOT NULL DEFAULT 1000,
  requests_per_day INT NOT NULL DEFAULT 10000,
  ai_requests_per_day INT NOT NULL DEFAULT 500,
  bulk_batch_size INT NOT NULL DEFAULT 100,
  webhook_max_count INT NOT NULL DEFAULT 10,
  enable_request_logging BOOLEAN DEFAULT true,
  enable_webhook BOOLEAN DEFAULT true,
  allowed_ips JSONB DEFAULT '[]',
  blocked_ips JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.api_gateway_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant can view own gateway config"
  ON public.api_gateway_config FOR SELECT
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "Tenant admin can update gateway config"
  ON public.api_gateway_config FOR UPDATE
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "System can insert gateway config"
  ON public.api_gateway_config FOR INSERT WITH CHECK (true);

-- 4. Feature Link Events - cross-module event bus (new)
CREATE TABLE IF NOT EXISTS public.feature_link_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  source_module TEXT NOT NULL,
  source_entity_type TEXT,
  source_entity_id UUID,
  event_type TEXT NOT NULL,
  target_modules JSONB DEFAULT '[]',
  payload JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending',
  processed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.feature_link_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_feature_link_tenant ON public.feature_link_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_feature_link_event ON public.feature_link_events(tenant_id, event_type);
CREATE INDEX IF NOT EXISTS idx_feature_link_status ON public.feature_link_events(status);
CREATE INDEX IF NOT EXISTS idx_feature_link_created ON public.feature_link_events(created_at DESC);
CREATE POLICY "Tenant can view own feature events"
  ON public.feature_link_events FOR SELECT
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));
CREATE POLICY "System can insert feature events"
  ON public.feature_link_events FOR INSERT WITH CHECK (true);
CREATE POLICY "System can update feature events"
  ON public.feature_link_events FOR UPDATE USING (true);

-- 5. RPC: Token bucket rate limiter (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  _tenant_id UUID,
  _user_id UUID,
  _bucket_key TEXT,
  _max_tokens INT DEFAULT 60,
  _refill_rate INT DEFAULT 10
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _bucket rate_limit_buckets%ROWTYPE;
  _now TIMESTAMPTZ := now();
  _minutes_elapsed FLOAT;
  _tokens_to_add INT;
  _new_tokens INT;
BEGIN
  SELECT * INTO _bucket
  FROM public.rate_limit_buckets
  WHERE tenant_id = _tenant_id AND bucket_key = _bucket_key
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUND THEN
    INSERT INTO public.rate_limit_buckets(tenant_id, user_id, bucket_key, tokens_remaining, max_tokens, refill_rate, request_count)
    VALUES(_tenant_id, _user_id, _bucket_key, _max_tokens - 1, _max_tokens, _refill_rate, 1)
    ON CONFLICT (tenant_id, bucket_key) DO NOTHING;
    RETURN true;
  END IF;

  _minutes_elapsed := EXTRACT(EPOCH FROM (_now - _bucket.last_refill_at)) / 60.0;
  _tokens_to_add := FLOOR(_minutes_elapsed * _refill_rate);

  IF _tokens_to_add > 0 THEN
    _new_tokens := LEAST(_bucket.tokens_remaining + _tokens_to_add, _max_tokens);
    UPDATE public.rate_limit_buckets
    SET tokens_remaining = _new_tokens, last_refill_at = _now, updated_at = _now
    WHERE tenant_id = _tenant_id AND bucket_key = _bucket_key;
    _bucket.tokens_remaining := _new_tokens;
  END IF;

  IF _bucket.tokens_remaining <= 0 THEN
    RETURN false;
  END IF;

  UPDATE public.rate_limit_buckets
  SET tokens_remaining = tokens_remaining - 1,
      request_count = request_count + 1,
      updated_at = _now
  WHERE tenant_id = _tenant_id AND bucket_key = _bucket_key;

  RETURN true;
END;
$$;

-- 6. RPC: Dispatch cross-module feature link event
CREATE OR REPLACE FUNCTION public.dispatch_feature_event(
  _tenant_id UUID,
  _source_module TEXT,
  _event_type TEXT,
  _source_entity_type TEXT DEFAULT NULL,
  _source_entity_id UUID DEFAULT NULL,
  _target_modules JSONB DEFAULT '[]',
  _payload JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _event_id UUID;
BEGIN
  INSERT INTO public.feature_link_events(
    tenant_id, source_module, source_entity_type, source_entity_id,
    event_type, target_modules, payload, status
  )
  VALUES(
    _tenant_id, _source_module, _source_entity_type, _source_entity_id,
    _event_type, _target_modules, _payload, 'pending'
  )
  RETURNING id INTO _event_id;
  RETURN _event_id;
END;
$$;

-- 7. Seed default gateway config for existing tenants
INSERT INTO public.api_gateway_config(tenant_id)
SELECT id FROM public.tenants
ON CONFLICT (tenant_id) DO NOTHING;
