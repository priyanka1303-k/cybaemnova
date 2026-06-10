
-- Add tenant_id column (nullable for backfill safety)
ALTER TABLE public.integration_settings
  ADD COLUMN IF NOT EXISTS tenant_id uuid;

-- Backfill the lone existing row to the default tenant
UPDATE public.integration_settings
SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid
WHERE tenant_id IS NULL;

-- Drop the global uniqueness constraint
ALTER TABLE public.integration_settings
  DROP CONSTRAINT IF EXISTS integration_settings_integration_name_key;

-- Per-tenant uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS integration_settings_tenant_integration_uidx
  ON public.integration_settings (tenant_id, integration_name);

-- Lookup index for inbound webhook secret -> tenant resolution
CREATE INDEX IF NOT EXISTS integration_settings_webhook_secret_idx
  ON public.integration_settings (webhook_secret) WHERE webhook_secret IS NOT NULL;

-- Index for tenant scans
CREATE INDEX IF NOT EXISTS integration_settings_tenant_idx
  ON public.integration_settings (tenant_id);
