-- Add 'legal' role to app_role enum for the dedicated Agreements module gating.
-- Safe-guarded: only adds if not present.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'public.app_role'::regtype
      AND enumlabel = 'legal'
  ) THEN
    ALTER TYPE public.app_role ADD VALUE 'legal';
  END IF;
END$$;

-- Add lead_id linkage on agreements (deal_id and client_id already exist)
ALTER TABLE public.agreements
  ADD COLUMN IF NOT EXISTS lead_id UUID NULL;

CREATE INDEX IF NOT EXISTS idx_agreements_lead_id ON public.agreements(lead_id) WHERE lead_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_agreements_deal_id ON public.agreements(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_agreements_client_id ON public.agreements(client_id) WHERE client_id IS NOT NULL;