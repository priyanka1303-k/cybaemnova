
-- 1. Add domain and enrichment_status to ai_prospects
ALTER TABLE public.ai_prospects
  ADD COLUMN IF NOT EXISTS domain TEXT,
  ADD COLUMN IF NOT EXISTS enrichment_status TEXT DEFAULT 'pending';

-- 2. Create unique index on (tenant_id, domain) where domain is not null
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_prospects_tenant_domain 
  ON public.ai_prospects (tenant_id, domain) 
  WHERE domain IS NOT NULL AND deleted_at IS NULL;

-- 3. Create index on enrichment_status for filtering
CREATE INDEX IF NOT EXISTS idx_ai_prospects_enrichment_status 
  ON public.ai_prospects (enrichment_status);

-- 4. Backfill domain from website for existing records
UPDATE public.ai_prospects
SET domain = LOWER(
  REGEXP_REPLACE(
    REGEXP_REPLACE(website, '^https?://(www\.)?', ''),
    '/.*$', ''
  )
)
WHERE website IS NOT NULL AND domain IS NULL;

-- 5. Backfill enrichment_status based on existing data
UPDATE public.ai_prospects
SET enrichment_status = 'completed'
WHERE ai_research_summary IS NOT NULL OR ai_it_needs_summary IS NOT NULL;

UPDATE public.ai_prospects
SET enrichment_status = 'pending'
WHERE enrichment_status IS NULL OR (enrichment_status = 'pending' AND ai_research_summary IS NULL);

-- 6. Update auto_link_lead_to_prospect to extract and use domain, and trigger auto-enrichment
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
      NEW.sales_executive_id,
      'Auto-created from Lead #' || NEW.lead_number,
      'pending'
    )
    RETURNING id INTO v_prospect_id;
  END IF;

  NEW.prospect_id := v_prospect_id;
  RETURN NEW;
END;
$$;

-- 7. Fix the score validation trigger to handle enrichment_status
CREATE OR REPLACE FUNCTION public.validate_prospect_score_after_enrichment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When enrichment completes and score is still 0/null, force a minimum
  IF (NEW.enrichment_status = 'completed' OR NEW.status = 'enriched') 
     AND (NEW.lead_score IS NULL OR NEW.lead_score = 0) THEN
    IF NEW.ai_research_summary IS NOT NULL 
       OR NEW.ai_it_needs_summary IS NOT NULL 
       OR NEW.ai_business_challenges IS NOT NULL
       OR NEW.industry IS NOT NULL THEN
      -- Force minimum score for enriched prospects
      NEW.lead_score := GREATEST(15, COALESCE(NEW.firmographic_score, 0) + COALESCE(NEW.intent_strength_score, 0));
      NEW.lead_classification := CASE
        WHEN NEW.lead_score >= 70 THEN 'hot'::lead_classification
        WHEN NEW.lead_score >= 40 THEN 'warm'::lead_classification
        ELSE 'cold'::lead_classification
      END;
      NEW.intent_level := CASE
        WHEN NEW.lead_score >= 70 THEN 'high'::intent_level
        WHEN NEW.lead_score >= 40 THEN 'medium'::intent_level
        ELSE 'low'::intent_level
      END;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_prospect_score ON public.ai_prospects;
CREATE TRIGGER trg_validate_prospect_score
  BEFORE UPDATE ON public.ai_prospects
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_prospect_score_after_enrichment();
