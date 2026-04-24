CREATE OR REPLACE FUNCTION public.auto_link_lead_to_prospect()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_prospect_id UUID;
  v_domain TEXT;
BEGIN
  -- Extract domain from email if available
  IF NEW.email IS NOT NULL AND NEW.email LIKE '%@%' THEN
    v_domain := LOWER(split_part(NEW.email, '@', 2));
    IF v_domain IN ('gmail.com','yahoo.com','hotmail.com','outlook.com','live.com','aol.com','icloud.com','mail.com','protonmail.com','yahoo.in','rediffmail.com') THEN
      v_domain := NULL;
    END IF;
  END IF;

  -- Try matching by domain first
  IF v_domain IS NOT NULL THEN
    SELECT id INTO v_prospect_id
    FROM public.ai_prospects
    WHERE tenant_id = NEW.tenant_id
      AND domain = v_domain
      AND deleted_at IS NULL
    LIMIT 1;
  END IF;

  -- Fallback: match by company name
  IF v_prospect_id IS NULL THEN
    SELECT id INTO v_prospect_id
    FROM public.ai_prospects
    WHERE tenant_id = NEW.tenant_id
      AND LOWER(company_name) = LOWER(NEW.business_name)
      AND deleted_at IS NULL
    LIMIT 1;
  END IF;

  -- If still no match, create a new AI prospect
  IF v_prospect_id IS NULL THEN
    INSERT INTO public.ai_prospects (
      tenant_id, company_name, domain, primary_contact_name, primary_contact_email,
      primary_contact_phone, city, status, data_source, created_by, source_details,
      enrichment_status
    ) VALUES (
      NEW.tenant_id, NEW.business_name, v_domain, NEW.contact_person, NEW.email,
      NEW.mobile, NEW.city, 'new'::ai_prospect_status, 'crm_lead'::prospect_data_source,
      COALESCE(NEW.created_by_user_id, NEW.assigned_to),
      'Auto-created from Lead #' || NEW.lead_number,
      'pending'
    )
    RETURNING id INTO v_prospect_id;
  END IF;

  NEW.prospect_id := v_prospect_id;
  RETURN NEW;
END;
$function$;