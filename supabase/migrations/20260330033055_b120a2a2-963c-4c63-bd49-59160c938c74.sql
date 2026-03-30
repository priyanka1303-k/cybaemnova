
-- Feature trials: per-feature temporary access with expiry
CREATE TABLE public.feature_trials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  addon_key TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  started_by UUID,
  trial_duration_days INTEGER NOT NULL DEFAULT 7,
  converted_to_paid BOOLEAN DEFAULT false,
  converted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, feature_key)
);

-- Enable RLS
ALTER TABLE public.feature_trials ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Tenants can view own trials"
  ON public.feature_trials FOR SELECT
  TO authenticated
  USING (tenant_id IN (
    SELECT tenant_id FROM public.tenant_memberships
    WHERE user_id = auth.uid() AND is_active = true
  ));

CREATE POLICY "Owners can manage trials"
  ON public.feature_trials FOR ALL
  TO authenticated
  USING (tenant_id IN (
    SELECT tenant_id FROM public.tenant_memberships
    WHERE user_id = auth.uid() AND is_active = true AND is_owner = true
  ));

-- Usage limit alerts table
CREATE TABLE public.usage_limit_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  alert_type TEXT NOT NULL DEFAULT 'warning',
  threshold_percent INTEGER NOT NULL,
  current_usage INTEGER NOT NULL DEFAULT 0,
  limit_value INTEGER NOT NULL,
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.usage_limit_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenants can view own alerts"
  ON public.usage_limit_alerts FOR SELECT
  TO authenticated
  USING (tenant_id IN (
    SELECT tenant_id FROM public.tenant_memberships
    WHERE user_id = auth.uid() AND is_active = true
  ));

CREATE POLICY "System can insert alerts"
  ON public.usage_limit_alerts FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id IN (
    SELECT tenant_id FROM public.tenant_memberships
    WHERE user_id = auth.uid() AND is_active = true
  ));
