
-- Phase 3: CRM matching, asset hierarchy, multi-location ticket fields

-- 1) Asset hierarchy: link assets to portal companies + locations + assigned user
ALTER TABLE public.assets
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.portal_companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.portal_company_locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_user_id uuid;

CREATE INDEX IF NOT EXISTS idx_assets_company_id ON public.assets(company_id);
CREATE INDEX IF NOT EXISTS idx_assets_location_id ON public.assets(location_id);

-- 2) IT tickets: company/location/account_manager fields
ALTER TABLE public.it_tickets
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.portal_companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.portal_company_locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_manager_id uuid;

CREATE INDEX IF NOT EXISTS idx_it_tickets_company_id ON public.it_tickets(company_id);

-- 3) Support tickets: add department + requester (multi-location ticket form)
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS requester_user_id uuid;

-- 4) CRM fuzzy match RPC: given a company name, suggest existing CRM clients
CREATE OR REPLACE FUNCTION public.fn_suggest_crm_clients(
  _tenant_id uuid,
  _name text,
  _email text DEFAULT NULL,
  _phone text DEFAULT NULL
) RETURNS TABLE (
  client_id uuid,
  business_name text,
  email text,
  mobile text,
  city text,
  match_score numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    c.id,
    c.business_name,
    c.email,
    c.mobile,
    c.city,
    GREATEST(
      similarity(lower(c.business_name), lower(coalesce(_name, ''))),
      CASE WHEN _email IS NOT NULL AND lower(c.email) = lower(_email) THEN 1.0 ELSE 0 END,
      CASE WHEN _phone IS NOT NULL AND regexp_replace(coalesce(c.mobile,''), '\D', '', 'g') =
                                       regexp_replace(_phone, '\D', '', 'g') AND _phone <> '' THEN 1.0 ELSE 0 END
    )::numeric AS match_score
  FROM public.clients c
  WHERE c.tenant_id = _tenant_id
    AND c.status = 'active'
    AND c.merged_into_client_id IS NULL
    AND (
      similarity(lower(c.business_name), lower(coalesce(_name,''))) > 0.35
      OR (_email IS NOT NULL AND lower(c.email) = lower(_email))
      OR (_phone IS NOT NULL AND regexp_replace(coalesce(c.mobile,''), '\D', '', 'g') =
                                 regexp_replace(_phone, '\D', '', 'g') AND _phone <> '')
    )
  ORDER BY match_score DESC
  LIMIT 8;
$$;

GRANT EXECUTE ON FUNCTION public.fn_suggest_crm_clients(uuid, text, text, text) TO authenticated;

-- 5) Manually link a portal company to existing CRM client
CREATE OR REPLACE FUNCTION public.fn_link_portal_company_to_client(
  _company_id uuid,
  _client_id uuid
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _tenant uuid;
BEGIN
  SELECT tenant_id INTO _tenant FROM public.portal_companies WHERE id = _company_id;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'Company not found'; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.clients WHERE id = _client_id AND tenant_id = _tenant) THEN
    RAISE EXCEPTION 'CRM client not found in tenant';
  END IF;

  UPDATE public.portal_companies SET client_id = _client_id, updated_at = now() WHERE id = _company_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.fn_link_portal_company_to_client(uuid, uuid) TO authenticated;

-- 6) Required extension for similarity()
CREATE EXTENSION IF NOT EXISTS pg_trgm;
