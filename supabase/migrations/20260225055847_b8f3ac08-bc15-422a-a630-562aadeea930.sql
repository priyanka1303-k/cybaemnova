
-- 1. Add 'non_relevant' to call_status enum on leads table
ALTER TYPE call_status ADD VALUE IF NOT EXISTS 'non_relevant';

-- 2. Add prospect_id, non_relevant_reason, is_scoring_excluded to leads
ALTER TABLE public.leads 
  ADD COLUMN IF NOT EXISTS prospect_id UUID REFERENCES public.ai_prospects(id),
  ADD COLUMN IF NOT EXISTS non_relevant_reason TEXT,
  ADD COLUMN IF NOT EXISTS is_scoring_excluded BOOLEAN DEFAULT false;

-- 3. Create index for lead <-> prospect lookup
CREATE INDEX IF NOT EXISTS idx_leads_prospect_id ON public.leads(prospect_id);

-- 4. Create a function to auto-link/create AI prospect when a lead is created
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
    -- Skip common free email providers
    IF v_domain NOT IN ('gmail.com','yahoo.com','hotmail.com','outlook.com','live.com','aol.com','icloud.com','mail.com','protonmail.com') THEN
      -- Check for existing prospect with same domain in same tenant
      SELECT id INTO v_prospect_id
      FROM public.ai_prospects
      WHERE tenant_id = NEW.tenant_id
        AND website ILIKE '%' || v_domain || '%'
        AND deleted_at IS NULL
      LIMIT 1;
    END IF;
  END IF;

  -- If no domain match, try matching by company name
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
      tenant_id, company_name, primary_contact_name, primary_contact_email,
      primary_contact_phone, city, status, data_source, created_by, source_details
    ) VALUES (
      NEW.tenant_id, NEW.business_name, NEW.contact_person, NEW.email,
      NEW.mobile, NEW.city, 'new'::prospect_status, 'crm_lead'::prospect_data_source, NEW.sales_executive_id,
      'Auto-created from Lead #' || NEW.lead_number
    )
    RETURNING id INTO v_prospect_id;
  END IF;

  -- Link the lead to the prospect
  NEW.prospect_id := v_prospect_id;
  
  RETURN NEW;
END;
$$;

-- 5. Create trigger on leads for auto-linking
DROP TRIGGER IF EXISTS trg_auto_link_lead_to_prospect ON public.leads;
CREATE TRIGGER trg_auto_link_lead_to_prospect
  BEFORE INSERT ON public.leads
  FOR EACH ROW
  WHEN (NEW.prospect_id IS NULL)
  EXECUTE FUNCTION public.auto_link_lead_to_prospect();

-- 6. Create function to force score recalculation when enrichment completes with 0 score  
CREATE OR REPLACE FUNCTION public.validate_prospect_score_after_enrichment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_score INTEGER;
BEGIN
  -- Only check when status changes to 'enriched' and score is 0 or null
  IF NEW.status = 'enriched' AND (NEW.lead_score IS NULL OR NEW.lead_score = 0) THEN
    -- Check if we have enriched data
    IF NEW.ai_research_summary IS NOT NULL 
       OR NEW.ai_it_needs_summary IS NOT NULL 
       OR NEW.ai_business_challenges IS NOT NULL THEN
      -- Force recalculation
      SELECT public.calculate_it_prospect_score(NEW.id) INTO v_score;
      
      -- If still 0 after recalc and we have data, assign minimum score
      IF v_score = 0 OR v_score IS NULL THEN
        NEW.lead_score := 15; -- minimum for enriched prospect
        NEW.lead_classification := 'cold'::lead_classification;
        NEW.intent_level := 'low'::intent_level;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_prospect_score ON public.ai_prospects;
CREATE TRIGGER trg_validate_prospect_score
  BEFORE UPDATE ON public.ai_prospects
  FOR EACH ROW
  WHEN (NEW.status = 'enriched')
  EXECUTE FUNCTION public.validate_prospect_score_after_enrichment();

-- 7. Auto-exclude non_relevant leads from scoring
CREATE OR REPLACE FUNCTION public.handle_non_relevant_lead()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.call_status = 'non_relevant' THEN
    NEW.is_scoring_excluded := true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_non_relevant_lead ON public.leads;
CREATE TRIGGER trg_handle_non_relevant_lead
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_non_relevant_lead();
