CREATE OR REPLACE FUNCTION public.convert_prospect_to_lead(p_prospect_id UUID, p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prospect RECORD;
  v_existing_lead_id UUID;
  v_new_lead_id UUID;
BEGIN
  SELECT * INTO v_prospect
  FROM public.prospects
  WHERE id = p_prospect_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prospect not found';
  END IF;
  
  IF v_prospect.status = 'converted_to_lead' THEN
    RAISE EXCEPTION 'Prospect already converted to lead';
  END IF;
  
  SELECT id INTO v_existing_lead_id
  FROM public.leads
  WHERE mobile = v_prospect.mobile
    AND is_archived = false
  LIMIT 1;
  
  IF v_existing_lead_id IS NOT NULL THEN
    RAISE EXCEPTION 'Lead already exists with this mobile number';
  END IF;
  
  INSERT INTO public.leads (
    business_name,
    contact_person,
    mobile,
    email,
    city,
    industry_id,
    sales_executive_id,
    lead_source,
    source_channel_detail,
    remarks,
    tenant_id
  ) VALUES (
    v_prospect.business_name,
    v_prospect.contact_person,
    v_prospect.mobile,
    v_prospect.email,
    v_prospect.city,
    v_prospect.industry_id,
    COALESCE(v_prospect.assigned_sales_executive_id, p_user_id),
    'telecalling',
    'Converted from Prospect List',
    v_prospect.notes,
    v_prospect.tenant_id
  )
  RETURNING id INTO v_new_lead_id;
  
  UPDATE public.prospects
  SET 
    status = 'converted_to_lead',
    converted_lead_id = v_new_lead_id,
    converted_at = now(),
    is_locked = true,
    updated_at = now()
  WHERE id = p_prospect_id;
  
  INSERT INTO public.prospect_audit_logs (
    tenant_id,
    action,
    entity_type,
    entity_id,
    new_values,
    performed_by
  ) VALUES (
    v_prospect.tenant_id,
    'convert_to_lead',
    'prospect',
    p_prospect_id,
    jsonb_build_object('lead_id', v_new_lead_id),
    p_user_id
  );
  
  RETURN v_new_lead_id;
END;
$$;