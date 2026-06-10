
-- 1. lead_integration_settings: tenant-scoped uniqueness
ALTER TABLE public.lead_integration_settings
  DROP CONSTRAINT IF EXISTS lead_integration_settings_integration_name_key;

ALTER TABLE public.lead_integration_settings
  ALTER COLUMN tenant_id DROP DEFAULT;

CREATE UNIQUE INDEX IF NOT EXISTS lead_integration_settings_tenant_integration_uidx
  ON public.lead_integration_settings (tenant_id, integration_name);

-- Helpful lookup indexes for resolving tenant from inbound API key / webhook secret
CREATE INDEX IF NOT EXISTS lead_integration_settings_api_key_idx
  ON public.lead_integration_settings (api_key) WHERE api_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS lead_integration_settings_webhook_secret_idx
  ON public.lead_integration_settings (webhook_secret) WHERE webhook_secret IS NOT NULL;

-- 2. Tenant-scoped duplicate check
CREATE OR REPLACE FUNCTION public.check_duplicate_lead_tenant(
  p_mobile text,
  p_tenant_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  existing_id uuid;
BEGIN
  IF p_tenant_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id INTO existing_id
  FROM public.leads
  WHERE mobile = p_mobile
    AND tenant_id = p_tenant_id
    AND is_duplicate = false
  LIMIT 1;

  RETURN existing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.check_duplicate_lead_tenant(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_duplicate_lead_tenant(text, uuid) TO authenticated, service_role;

-- 3. Tenant-scoped round-robin sales executive selection
CREATE OR REPLACE FUNCTION public.get_next_sales_executive_for_tenant(
  p_tenant_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  sales_execs uuid[];
  selected_id uuid;
BEGIN
  IF p_tenant_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Only sales executives belonging to this tenant
  SELECT ARRAY_AGG(ur.user_id ORDER BY ur.user_id) INTO sales_execs
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.role = 'sales_executive'
    AND p.tenant_id = p_tenant_id;

  IF sales_execs IS NULL OR array_length(sales_execs, 1) = 0 THEN
    RETURN NULL;
  END IF;

  -- Simple pseudo-random pick (per-tenant tracker would require new table; ok for now)
  selected_id := sales_execs[1 + floor(random() * array_length(sales_execs, 1))::int];

  RETURN selected_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_next_sales_executive_for_tenant(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_next_sales_executive_for_tenant(uuid) TO authenticated, service_role;
