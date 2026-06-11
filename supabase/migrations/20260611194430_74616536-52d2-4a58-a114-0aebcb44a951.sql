
-- Auto-sync CRM clients -> ITSM portal_companies (one-way)
CREATE OR REPLACE FUNCTION public.sync_client_to_portal_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing uuid;
BEGIN
  -- Skip if a portal_company already linked to this client
  SELECT id INTO v_existing
  FROM public.portal_companies
  WHERE client_id = NEW.id
  LIMIT 1;

  IF v_existing IS NULL THEN
    INSERT INTO public.portal_companies (
      tenant_id, name, email, phone, website, industry, city, state, country,
      client_id, status, approved_at
    ) VALUES (
      NEW.tenant_id,
      NEW.business_name,
      NEW.email,
      NEW.mobile,
      NEW.website_url,
      NULL,
      NEW.city,
      NEW.state_province,
      NEW.country,
      NEW.id,
      'approved',
      now()
    );
  ELSE
    -- Keep core fields in sync on update
    IF TG_OP = 'UPDATE' THEN
      UPDATE public.portal_companies
      SET name    = COALESCE(NEW.business_name, name),
          email   = COALESCE(NEW.email, email),
          phone   = COALESCE(NEW.mobile, phone),
          website = COALESCE(NEW.website_url, website),
          city    = COALESCE(NEW.city, city),
          state   = COALESCE(NEW.state_province, state),
          country = COALESCE(NEW.country, country),
          updated_at = now()
      WHERE id = v_existing;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_client_to_portal_company ON public.clients;
CREATE TRIGGER trg_sync_client_to_portal_company
AFTER INSERT OR UPDATE OF business_name, email, mobile, website_url, city, state_province, country
ON public.clients
FOR EACH ROW
EXECUTE FUNCTION public.sync_client_to_portal_company();

-- Backfill: create portal_companies for existing CRM clients that don't have one yet
INSERT INTO public.portal_companies (tenant_id, name, email, phone, website, city, state, country, client_id, status, approved_at)
SELECT c.tenant_id, c.business_name, c.email, c.mobile, c.website_url, c.city, c.state_province, c.country, c.id, 'approved', now()
FROM public.clients c
WHERE c.status = 'active'
  AND NOT EXISTS (SELECT 1 FROM public.portal_companies pc WHERE pc.client_id = c.id);

-- When a ticket gets a company_id but no client_id, auto-fill client_id from portal_companies
CREATE OR REPLACE FUNCTION public.fill_ticket_client_from_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.company_id IS NOT NULL AND NEW.client_id IS NULL THEN
    SELECT client_id INTO NEW.client_id FROM public.portal_companies WHERE id = NEW.company_id;
  END IF;
  -- Reverse: company_id missing but client_id present -> resolve
  IF NEW.client_id IS NOT NULL AND NEW.company_id IS NULL THEN
    SELECT id INTO NEW.company_id FROM public.portal_companies WHERE client_id = NEW.client_id LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fill_ticket_client_from_company ON public.support_tickets;
CREATE TRIGGER trg_fill_ticket_client_from_company
BEFORE INSERT OR UPDATE OF company_id, client_id ON public.support_tickets
FOR EACH ROW
EXECUTE FUNCTION public.fill_ticket_client_from_company();
