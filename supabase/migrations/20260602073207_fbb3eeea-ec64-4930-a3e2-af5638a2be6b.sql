
-- Track lead created from a data capture upload to prevent duplicates
ALTER TABLE public.data_capture_uploads
  ADD COLUMN IF NOT EXISTS lead_id UUID NULL REFERENCES public.leads(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_dcu_lead_id ON public.data_capture_uploads(lead_id);

-- Trigger function: when a business_card upload is approved, create a CRM lead.
CREATE OR REPLACE FUNCTION public.create_lead_from_data_capture()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fields jsonb;
  v_first text;
  v_last text;
  v_full text;
  v_company text;
  v_mobile text;
  v_email text;
  v_title text;
  v_city text;
  v_business text;
  v_contact text;
  v_new_lead_id uuid;
BEGIN
  -- Only act on transition into approved
  IF NEW.approval_status IS DISTINCT FROM 'approved' THEN
    RETURN NEW;
  END IF;
  IF OLD.approval_status IS NOT DISTINCT FROM NEW.approval_status THEN
    RETURN NEW;
  END IF;
  IF NEW.doc_type <> 'business_card' THEN
    RETURN NEW;
  END IF;
  IF NEW.lead_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_fields := COALESCE(NEW.extracted_fields, '{}'::jsonb);
  v_first   := NULLIF(trim(v_fields->>'first_name'), '');
  v_last    := NULLIF(trim(v_fields->>'last_name'), '');
  v_full    := NULLIF(trim(v_fields->>'full_name'), '');
  v_company := NULLIF(trim(v_fields->>'company_name'), '');
  v_mobile  := NULLIF(trim(v_fields->>'mobile'), '');
  v_email   := NULLIF(trim(v_fields->>'email'), '');
  v_title   := NULLIF(trim(v_fields->>'title'), '');
  v_city    := NULLIF(trim(COALESCE(v_fields->>'city', NEW.geo_address)), '');

  v_contact := COALESCE(
    v_full,
    NULLIF(trim(concat_ws(' ', v_first, v_last)), ''),
    split_part(COALESCE(v_email,''), '@', 1),
    'Unknown'
  );
  v_business := COALESCE(v_company, v_contact, 'Unknown');
  v_city := COALESCE(v_city, 'Unknown');

  -- Try to reuse an existing lead in same tenant matching mobile or email
  IF v_mobile IS NOT NULL THEN
    SELECT id INTO v_new_lead_id
    FROM public.leads
    WHERE tenant_id = NEW.tenant_id AND mobile = v_mobile
    LIMIT 1;
  END IF;
  IF v_new_lead_id IS NULL AND v_email IS NOT NULL THEN
    SELECT id INTO v_new_lead_id
    FROM public.leads
    WHERE tenant_id = NEW.tenant_id AND lower(email) = lower(v_email)
    LIMIT 1;
  END IF;

  IF v_new_lead_id IS NULL THEN
    INSERT INTO public.leads (
      tenant_id, assigned_to, created_by_user_id,
      business_name, contact_person, mobile, email, city,
      lead_source, remarks
    ) VALUES (
      NEW.tenant_id,
      COALESCE(NEW.approved_by, NEW.uploaded_by),
      NEW.uploaded_by,
      v_business,
      v_contact,
      COALESCE(v_mobile, 'N/A'),
      v_email,
      v_city,
      'custom_api'::lead_source,
      CONCAT('Imported from Smart Data Capture (business card)',
             CASE WHEN v_title IS NOT NULL THEN ' — ' || v_title ELSE '' END)
    )
    RETURNING id INTO v_new_lead_id;
  END IF;

  NEW.lead_id := v_new_lead_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_create_lead_from_dcu ON public.data_capture_uploads;
CREATE TRIGGER trg_create_lead_from_dcu
  BEFORE UPDATE ON public.data_capture_uploads
  FOR EACH ROW
  EXECUTE FUNCTION public.create_lead_from_data_capture();
