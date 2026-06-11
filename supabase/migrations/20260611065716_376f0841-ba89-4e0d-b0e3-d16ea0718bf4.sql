
CREATE TABLE IF NOT EXISTS public.proposal_v2_workflow_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  proposal_id UUID NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  actor_id UUID,
  actor_name TEXT,
  actor_email TEXT,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.proposal_v2_workflow_events TO authenticated;
GRANT ALL ON public.proposal_v2_workflow_events TO service_role;

ALTER TABLE public.proposal_v2_workflow_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workflow tenant select" ON public.proposal_v2_workflow_events
FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "workflow tenant insert" ON public.proposal_v2_workflow_events
FOR INSERT TO authenticated WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE INDEX IF NOT EXISTS idx_proposal_v2_workflow_proposal ON public.proposal_v2_workflow_events(proposal_id, created_at DESC);

-- Signatures (customer + company)
CREATE TABLE IF NOT EXISTS public.proposal_v2_signatures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  proposal_id UUID NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  party TEXT NOT NULL CHECK (party IN ('customer','company')),
  signer_name TEXT NOT NULL,
  signer_email TEXT,
  signer_title TEXT,
  signature_image TEXT,
  otp_verified BOOLEAN NOT NULL DEFAULT false,
  ip_address TEXT,
  user_agent TEXT,
  signed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.proposal_v2_signatures TO authenticated;
GRANT SELECT ON public.proposal_v2_signatures TO anon;
GRANT ALL ON public.proposal_v2_signatures TO service_role;

ALTER TABLE public.proposal_v2_signatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "signatures tenant select" ON public.proposal_v2_signatures
FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "signatures tenant insert" ON public.proposal_v2_signatures
FOR INSERT TO authenticated WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Anonymous (portal) read access via valid share token
CREATE POLICY "signatures public read" ON public.proposal_v2_signatures
FOR SELECT TO anon USING (EXISTS (
  SELECT 1 FROM public.proposals_v2 p
  WHERE p.id = proposal_id
    AND p.share_token IS NOT NULL
    AND (p.share_expires_at IS NULL OR p.share_expires_at > now())
));

CREATE INDEX IF NOT EXISTS idx_proposal_v2_signatures_proposal ON public.proposal_v2_signatures(proposal_id);
