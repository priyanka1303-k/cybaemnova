-- Create a robust database function for AI Prospect to Lead conversion
-- This handles duplicate detection, field mapping, and transactional integrity

CREATE OR REPLACE FUNCTION public.convert_ai_prospect_to_lead(
  p_prospect_id UUID,
  p_user_id UUID,
  p_business_name TEXT,
  p_contact_person TEXT,
  p_mobile TEXT,
  p_email TEXT DEFAULT NULL,
  p_city TEXT DEFAULT 'Unknown',
  p_industry_id UUID DEFAULT NULL,
  p_lead_source TEXT DEFAULT 'telecalling',
  p_client_category TEXT DEFAULT 'local_service',
  p_remarks TEXT DEFAULT NULL,
  p_lead_score INTEGER DEFAULT NULL,
  p_interested_services UUID[] DEFAULT '{}'::UUID[],
  p_expected_amount INTEGER DEFAULT NULL,
  p_force_convert BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_prospect RECORD;
  v_existing_lead_id UUID;
  v_existing_lead_mobile UUID;
  v_new_lead_id UUID;
  v_tenant_id UUID;
  v_profile RECORD;
BEGIN
  -- Get prospect data
  SELECT * INTO v_prospect
  FROM public.ai_prospects
  WHERE id = p_prospect_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'PROSPECT_NOT_FOUND',
      'message', 'Prospect not found'
    );
  END IF;
  
  -- Check if already converted
  IF v_prospect.status = 'converted' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'ALREADY_CONVERTED',
      'message', 'Prospect has already been converted to a lead',
      'existing_lead_id', v_prospect.converted_lead_id
    );
  END IF;
  
  -- Get user's tenant and profile
  SELECT tenant_id, branch_id INTO v_profile
  FROM public.profiles
  WHERE id = p_user_id;
  
  v_tenant_id := v_profile.tenant_id;
  
  -- Check for duplicate by mobile (if not forcing)
  IF NOT p_force_convert AND p_mobile IS NOT NULL AND p_mobile != '' THEN
    SELECT id INTO v_existing_lead_mobile
    FROM public.leads
    WHERE mobile = p_mobile
      AND is_archived = false
      AND (tenant_id = v_tenant_id OR tenant_id IS NULL)
    LIMIT 1;
    
    IF v_existing_lead_mobile IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'DUPLICATE_MOBILE',
        'message', 'A lead with this mobile number already exists',
        'duplicate_lead_id', v_existing_lead_mobile,
        'duplicate_type', 'mobile'
      );
    END IF;
  END IF;
  
  -- Check for duplicate by email (if not forcing)
  IF NOT p_force_convert AND p_email IS NOT NULL AND p_email != '' THEN
    SELECT id INTO v_existing_lead_id
    FROM public.leads
    WHERE email = p_email
      AND is_archived = false
      AND (tenant_id = v_tenant_id OR tenant_id IS NULL)
    LIMIT 1;
    
    IF v_existing_lead_id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'DUPLICATE_EMAIL',
        'message', 'A lead with this email already exists',
        'duplicate_lead_id', v_existing_lead_id,
        'duplicate_type', 'email'
      );
    END IF;
  END IF;
  
  -- Create the lead
  INSERT INTO public.leads (
    business_name,
    contact_person,
    mobile,
    email,
    city,
    industry_id,
    sales_executive_id,
    lead_source,
    client_category,
    source_channel_detail,
    remarks,
    lead_score,
    interested_services,
    expected_amount,
    tenant_id,
    branch_id,
    created_by
  ) VALUES (
    p_business_name,
    COALESCE(NULLIF(p_contact_person, ''), 'Unknown Contact'),
    COALESCE(NULLIF(p_mobile, ''), 'N/A'),
    NULLIF(p_email, ''),
    COALESCE(NULLIF(p_city, ''), 'Unknown'),
    p_industry_id,
    p_user_id,
    COALESCE(p_lead_source, 'telecalling')::lead_source,
    COALESCE(p_client_category, 'local_service')::client_category,
    'Converted from AI Prospect - Score: ' || COALESCE(v_prospect.lead_score::TEXT, 'N/A') || 
    CASE WHEN v_prospect.lead_classification IS NOT NULL 
      THEN ' (' || v_prospect.lead_classification || ')' ELSE '' END,
    COALESCE(p_remarks, v_prospect.ai_research_summary),
    COALESCE(p_lead_score, v_prospect.lead_score),
    COALESCE(p_interested_services, '{}'::UUID[]),
    p_expected_amount,
    v_tenant_id,
    v_profile.branch_id,
    p_user_id
  )
  RETURNING id INTO v_new_lead_id;
  
  -- Update prospect status
  UPDATE public.ai_prospects
  SET 
    status = 'converted',
    converted_lead_id = v_new_lead_id,
    converted_at = now(),
    updated_at = now()
  WHERE id = p_prospect_id;
  
  -- Log the conversion in audit
  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values)
  VALUES (
    p_user_id,
    'CONVERT_AI_PROSPECT',
    'ai_prospect',
    p_prospect_id,
    jsonb_build_object(
      'lead_id', v_new_lead_id,
      'prospect_id', p_prospect_id,
      'prospect_score', v_prospect.lead_score,
      'prospect_classification', v_prospect.lead_classification
    )
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'lead_id', v_new_lead_id,
    'prospect_id', p_prospect_id,
    'message', 'Prospect converted to lead successfully'
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', 'CONVERSION_FAILED',
    'message', SQLERRM,
    'detail', SQLSTATE
  );
END;
$$;

-- Create conversion audit log table for tracking
CREATE TABLE IF NOT EXISTS public.ai_prospect_conversion_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prospect_id UUID NOT NULL REFERENCES public.ai_prospects(id),
  lead_id UUID REFERENCES public.leads(id),
  converted_by UUID REFERENCES public.profiles(id),
  conversion_status TEXT NOT NULL, -- 'success', 'failed', 'duplicate_blocked'
  error_code TEXT,
  error_message TEXT,
  field_mappings JSONB, -- Store the field values used
  duplicate_lead_id UUID, -- If blocked due to duplicate
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_prospect_conversion_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view conversion logs for their tenant"
  ON public.ai_prospect_conversion_logs
  FOR SELECT
  USING (
    tenant_id IS NULL OR 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Users can insert conversion logs"
  ON public.ai_prospect_conversion_logs
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
  );

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_conversion_logs_prospect ON public.ai_prospect_conversion_logs(prospect_id);
CREATE INDEX IF NOT EXISTS idx_conversion_logs_lead ON public.ai_prospect_conversion_logs(lead_id);
CREATE INDEX IF NOT EXISTS idx_conversion_logs_tenant ON public.ai_prospect_conversion_logs(tenant_id);