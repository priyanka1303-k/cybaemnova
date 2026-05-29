
CREATE OR REPLACE FUNCTION public.fn_on_company_approved()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_client_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    NEW.approved_at := COALESCE(NEW.approved_at, now());
    IF NEW.client_id IS NULL THEN
      INSERT INTO public.clients (
        tenant_id, business_name, email, mobile, website_url,
        address, city, state_province, country, tax_id, status
      ) VALUES (
        NEW.tenant_id,
        NEW.name,
        NEW.email,
        COALESCE(NEW.phone, ''),
        NEW.website,
        NEW.address,
        NEW.city,
        NEW.state,
        NEW.country,
        NEW.gst_number,
        'active'
      ) RETURNING id INTO v_client_id;
      NEW.client_id := v_client_id;
    END IF;

    UPDATE public.portal_company_members
      SET status = 'active', approved_by = NEW.approved_by, approved_at = now()
      WHERE company_id = NEW.id AND status = 'pending';

    UPDATE public.portal_users pu
      SET client_id = NEW.client_id
      FROM public.portal_company_members pcm
      WHERE pcm.company_id = NEW.id
        AND pcm.portal_user_id = pu.id
        AND (pu.client_id IS NULL OR pu.client_id <> NEW.client_id);
  END IF;
  RETURN NEW;
END;
$function$;
