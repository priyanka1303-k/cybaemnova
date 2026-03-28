
-- Proposal approvals table
CREATE TABLE IF NOT EXISTS public.proposal_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
  tenant_id UUID,
  approver_id UUID,
  approval_level INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  comments TEXT,
  approved_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Proposal e-sign tracking table
CREATE TABLE IF NOT EXISTS public.proposal_esign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
  tenant_id UUID,
  signer_email TEXT NOT NULL,
  signer_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  otp_verified BOOLEAN DEFAULT false,
  sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  declined_at TIMESTAMPTZ,
  sent_by UUID,
  ip_address TEXT,
  signature_data TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add fields to proposals
ALTER TABLE public.proposals 
  ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS discount_value NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS margin_percent NUMERIC,
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC,
  ADD COLUMN IF NOT EXISTS base_currency TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS esign_status TEXT DEFAULT 'none';

-- RLS
ALTER TABLE public.proposal_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_esign ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_select_proposal_approvals" ON public.proposal_approvals FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_insert_proposal_approvals" ON public.proposal_approvals FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_update_proposal_approvals" ON public.proposal_approvals FOR UPDATE TO authenticated USING (true);

CREATE POLICY "auth_select_proposal_esign" ON public.proposal_esign FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_insert_proposal_esign" ON public.proposal_esign FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_update_proposal_esign" ON public.proposal_esign FOR UPDATE TO authenticated USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.proposal_approvals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.proposal_esign;
