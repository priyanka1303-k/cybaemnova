
CREATE TABLE IF NOT EXISTS public.platform_gateway_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  razorpay_key_id TEXT,
  razorpay_key_secret TEXT,
  stripe_secret_key TEXT,
  stripe_publishable_key TEXT,
  zoho_client_id TEXT,
  zoho_client_secret TEXT,
  zoho_refresh_token TEXT,
  zoho_org_id TEXT,
  zoho_accounts_domain TEXT DEFAULT 'https://accounts.zoho.in',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_gateway_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can manage gateway config"
  ON public.platform_gateway_config FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'super_admin'
    )
  );
