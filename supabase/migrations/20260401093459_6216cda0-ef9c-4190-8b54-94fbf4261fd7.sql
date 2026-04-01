
-- Zoho subscription billing logs table
CREATE TABLE public.zoho_billing_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.tenants(id),
  event_type TEXT NOT NULL,
  zoho_subscription_id TEXT,
  zoho_customer_id TEXT,
  zoho_plan_code TEXT,
  payload JSONB DEFAULT '{}',
  status TEXT DEFAULT 'received',
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.zoho_billing_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view billing logs"
  ON public.zoho_billing_logs FOR SELECT
  TO authenticated
  USING (tenant_id IN (
    SELECT tm.tenant_id FROM public.tenant_memberships tm
    WHERE tm.user_id = auth.uid() AND tm.is_active = true
  ));

-- Add Zoho fields to tenant_subscriptions
ALTER TABLE public.tenant_subscriptions
  ADD COLUMN IF NOT EXISTS zoho_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS zoho_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS payment_provider TEXT DEFAULT 'manual';

-- Index for webhook lookups
CREATE INDEX IF NOT EXISTS idx_zoho_billing_logs_subscription
  ON public.zoho_billing_logs(zoho_subscription_id);

CREATE INDEX IF NOT EXISTS idx_tenant_subscriptions_zoho
  ON public.tenant_subscriptions(zoho_subscription_id);
