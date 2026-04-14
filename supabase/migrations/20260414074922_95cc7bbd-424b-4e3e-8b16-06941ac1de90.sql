
CREATE OR REPLACE FUNCTION public.convert_crm_prospect_to_lead(
  p_prospect_id uuid,
  p_user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prospect RECORD;
  v_lead_id uuid;
  v_tenant_id uuid;
BEGIN
  -- Get prospect data from CRM prospects table
  SELECT * INTO v_prospect FROM prospects WHERE id = p_prospect_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prospect not found';
  END IF;

  -- Check if already converted
  IF v_prospect.status = 'converted_to_lead' THEN
    RAISE EXCEPTION 'Prospect is already converted to a lead';
  END IF;

  -- Get tenant_id from the converting user's profile
  SELECT tenant_id INTO v_tenant_id FROM profiles WHERE id = p_user_id;

  -- Create lead from prospect
  INSERT INTO leads (
    business_name,
    contact_person,
    mobile,
    email,
    city,
    service_type,
    lead_source,
    prospect_id,
    created_by_user_id,
    source_created_by,
    sales_executive_id,
    tenant_id,
    remarks,
    call_status
  ) VALUES (
    v_prospect.business_name,
    COALESCE(v_prospect.contact_person, v_prospect.business_name),
    COALESCE(v_prospect.mobile, ''),
    v_prospect.email,
    COALESCE(v_prospect.city, ''),
    COALESCE(v_prospect.service_category, ''),
    COALESCE(v_prospect.source, 'prospect_hub'),
    p_prospect_id,
    p_user_id,
    v_prospect.created_by_user_id,
    COALESCE(v_prospect.assigned_sales_executive_id, p_user_id),
    COALESCE(v_tenant_id, v_prospect.tenant_id),
    v_prospect.notes,
    'new'
  ) RETURNING id INTO v_lead_id;

  -- Update prospect status
  UPDATE prospects
  SET status = 'converted_to_lead',
      is_converted = true,
      converted_at = now(),
      converted_lead_id = v_lead_id
  WHERE id = p_prospect_id;

  RETURN v_lead_id;
END;
$$;
