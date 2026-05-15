CREATE OR REPLACE FUNCTION public.convert_crm_prospect_to_lead(p_prospect_id uuid, p_user_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_prospect RECORD;
  v_lead_id uuid;
  v_tenant_id uuid;
  v_lead_source lead_source;
BEGIN
  SELECT * INTO v_prospect FROM prospects WHERE id = p_prospect_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prospect not found';
  END IF;

  IF v_prospect.status = 'converted_to_lead' THEN
    RAISE EXCEPTION 'Prospect is already converted to a lead';
  END IF;

  SELECT tenant_id INTO v_tenant_id FROM profiles WHERE id = p_user_id;

  v_lead_source := CASE v_prospect.source::text
    WHEN 'campaign' THEN 'meta'::lead_source
    WHEN 'api' THEN 'custom_api'::lead_source
    WHEN 'chrome_extension' THEN 'linkedin'::lead_source
    WHEN 'ai_auto_discovery' THEN 'custom_api'::lead_source
    WHEN 'excel_upload' THEN 'referral'::lead_source
    WHEN 'csv_upload' THEN 'referral'::lead_source
    WHEN 'manual' THEN 'telecalling'::lead_source
    ELSE 'telecalling'::lead_source
  END;

  INSERT INTO leads (
    business_name, contact_person, mobile, email, city,
    service_type, lead_source, prospect_id, created_by_user_id,
    source_created_by, assigned_to, tenant_id, remarks, call_status
  ) VALUES (
    v_prospect.business_name,
    COALESCE(v_prospect.contact_person, v_prospect.business_name),
    COALESCE(v_prospect.mobile, ''),
    v_prospect.email,
    COALESCE(v_prospect.city, ''),
    COALESCE(v_prospect.service_category, ''),
    v_lead_source,
    p_prospect_id,
    p_user_id,
    v_prospect.created_by_user_id,
    COALESCE(v_prospect.assigned_sales_executive_id, v_prospect.assigned_to, p_user_id),
    COALESCE(v_tenant_id, v_prospect.tenant_id),
    v_prospect.notes,
    'new'
  ) RETURNING id INTO v_lead_id;

  UPDATE prospects
  SET status = 'converted_to_lead',
      is_converted = true,
      converted_at = now(),
      converted_lead_id = v_lead_id
  WHERE id = p_prospect_id;

  RETURN v_lead_id;
END;
$function$;