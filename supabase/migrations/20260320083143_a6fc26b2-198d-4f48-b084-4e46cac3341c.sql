
-- Add synced_prospect_id to marketing_leads
ALTER TABLE public.marketing_leads
  ADD COLUMN IF NOT EXISTS synced_prospect_id uuid REFERENCES public.ai_prospects(id) ON DELETE SET NULL;

-- Add marketing_lead_id to ai_prospects
ALTER TABLE public.ai_prospects
  ADD COLUMN IF NOT EXISTS marketing_lead_id uuid REFERENCES public.marketing_leads(id) ON DELETE SET NULL;

-- Add sync_status to marketing_leads
ALTER TABLE public.marketing_leads
  ADD COLUMN IF NOT EXISTS prospect_sync_status text NOT NULL DEFAULT 'not_synced';

-- Add sync error message
ALTER TABLE public.marketing_leads
  ADD COLUMN IF NOT EXISTS prospect_sync_error text;

-- Index for dedup lookups
CREATE INDEX IF NOT EXISTS idx_ai_prospects_email_dedup ON public.ai_prospects(primary_contact_email) WHERE primary_contact_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_prospects_phone_dedup ON public.ai_prospects(primary_contact_phone) WHERE primary_contact_phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_prospects_marketing_lead ON public.ai_prospects(marketing_lead_id) WHERE marketing_lead_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_leads_synced_prospect ON public.marketing_leads(synced_prospect_id) WHERE synced_prospect_id IS NOT NULL;
