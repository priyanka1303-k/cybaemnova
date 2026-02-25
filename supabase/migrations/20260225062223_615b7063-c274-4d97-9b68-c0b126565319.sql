
-- Fix the auto_link_lead_to_prospect function to use valid prospect_status enum value
CREATE OR REPLACE FUNCTION public.auto_link_lead_to_prospect()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prospect_id UUID;
  v_domain TEXT;
BEGIN
  -- Extract domain from email if available
  IF NEW.email IS NOT NULL AND NEW.email LIKE '%@%' THEN
    v_domain := split_part(NEW.email, '@', 2);
    IF v_domain NOT IN ('gmail.com','yahoo.com','hotmail.com','outlook.com','live.com','aol.com','icloud.com','mail.com','protonmail.com') THEN
      SELECT id INTO v_prospect_id
      FROM public.ai_prospects
      WHERE tenant_id = NEW.tenant_id
        AND website ILIKE '%' || v_domain || '%'
        AND deleted_at IS NULL
      LIMIT 1;
    END IF;
  END IF;

  IF v_prospect_id IS NULL THEN
    SELECT id INTO v_prospect_id
    FROM public.ai_prospects
    WHERE tenant_id = NEW.tenant_id
      AND LOWER(company_name) = LOWER(NEW.business_name)
      AND deleted_at IS NULL
    LIMIT 1;
  END IF;

  IF v_prospect_id IS NULL THEN
    INSERT INTO public.ai_prospects (
      tenant_id, company_name, primary_contact_name, primary_contact_email,
      primary_contact_phone, city, status, data_source, created_by, source_details
    ) VALUES (
      NEW.tenant_id, NEW.business_name, NEW.contact_person, NEW.email,
      NEW.mobile, NEW.city, 'not_called'::prospect_status, 'crm_lead'::prospect_data_source, NEW.sales_executive_id,
      'Auto-created from Lead #' || NEW.lead_number
    )
    RETURNING id INTO v_prospect_id;
  END IF;

  NEW.prospect_id := v_prospect_id;
  RETURN NEW;
END;
$$;
