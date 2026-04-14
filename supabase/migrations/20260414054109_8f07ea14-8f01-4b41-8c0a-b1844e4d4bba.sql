
-- Add source_created_by to leads table
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_created_by uuid NULL;

-- Index for fast filtering
CREATE INDEX IF NOT EXISTS idx_leads_source_created_by ON public.leads (source_created_by);

-- Update convert_prospect_to_lead function to populate source_created_by
CREATE OR REPLACE FUNCTION public.convert_prospect_to_lead(p_prospect_id uuid, p_user_id uuid)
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
  -- Get prospect data
  SELECT * INTO v_prospect FROM ai_prospects WHERE id = p_prospect_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prospect not found';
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
    v_prospect.company_name,
    COALESCE(v_prospect.primary_contact_name, v_prospect.company_name),
    COALESCE(v_prospect.primary_contact_phone, ''),
    v_prospect.primary_contact_email,
    COALESCE(v_prospect.city, ''),
    COALESCE((v_prospect.ai_likely_service_needs::jsonb)->>0, ''),
    'ai_prospecting',
    p_prospect_id,
    p_user_id,
    v_prospect.created_by,
    COALESCE(v_prospect.assigned_to, p_user_id),
    COALESCE(v_tenant_id, v_prospect.tenant_id),
    v_prospect.ai_research_summary,
    'new'
  ) RETURNING id INTO v_lead_id;

  -- Update prospect status
  UPDATE ai_prospects
  SET status = 'converted_to_lead',
      converted_at = now(),
      converted_lead_id = v_lead_id::text
  WHERE id = p_prospect_id;

  RETURN v_lead_id;
END;
$$;
