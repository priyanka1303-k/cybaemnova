
-- Platform settings table
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  trial_duration_days INTEGER DEFAULT 7,
  grace_period_days INTEGER DEFAULT 3,
  max_users_per_plan INTEGER DEFAULT 100,
  maintenance_mode BOOLEAN DEFAULT false,
  default_addon_visibility BOOLEAN DEFAULT true,
  max_ai_credits_per_tenant INTEGER DEFAULT 1000,
  auto_suspend_after_days INTEGER DEFAULT 7,
  allow_public_signup BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default row
INSERT INTO public.platform_settings (id) VALUES ('global') ON CONFLICT DO NOTHING;

-- Tenant pricing overrides table
CREATE TABLE IF NOT EXISTS public.tenant_pricing_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  core_price_override NUMERIC,
  addon_price_overrides JSONB,
  discount_override NUMERIC,
  is_locked BOOLEAN DEFAULT false,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id)
);

-- Add addon_prices column to platform_pricing_config if not exists
ALTER TABLE public.platform_pricing_config ADD COLUMN IF NOT EXISTS addon_prices JSONB;

-- RLS for platform_settings
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins can manage platform settings"
  ON public.platform_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- RLS for tenant_pricing_overrides
ALTER TABLE public.tenant_pricing_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins can manage tenant pricing overrides"
  ON public.tenant_pricing_overrides FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));
