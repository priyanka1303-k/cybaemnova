
ALTER TABLE public.proposals_v2
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS shared_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS customer_response_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_proposals_v2_share_token ON public.proposals_v2(share_token) WHERE share_token IS NOT NULL;

-- Allow anonymous SELECT only when share_token is provided and not expired
DROP POLICY IF EXISTS "proposals_v2 public read by token" ON public.proposals_v2;
CREATE POLICY "proposals_v2 public read by token"
ON public.proposals_v2 FOR SELECT TO anon, authenticated
USING (
  share_token IS NOT NULL
  AND (share_expires_at IS NULL OR share_expires_at > now())
);

GRANT SELECT ON public.proposals_v2 TO anon;

-- Same for sections, line items, phases (read-only via token relationship)
DROP POLICY IF EXISTS "proposal_v2_sections public read" ON public.proposal_v2_sections;
CREATE POLICY "proposal_v2_sections public read"
ON public.proposal_v2_sections FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.proposals_v2 p
  WHERE p.id = proposal_id
    AND p.share_token IS NOT NULL
    AND (p.share_expires_at IS NULL OR p.share_expires_at > now())
));

DROP POLICY IF EXISTS "proposal_v2_line_items public read" ON public.proposal_v2_line_items;
CREATE POLICY "proposal_v2_line_items public read"
ON public.proposal_v2_line_items FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.proposals_v2 p
  WHERE p.id = proposal_id
    AND p.share_token IS NOT NULL
    AND (p.share_expires_at IS NULL OR p.share_expires_at > now())
));

DROP POLICY IF EXISTS "proposal_v2_phases public read" ON public.proposal_v2_phases;
CREATE POLICY "proposal_v2_phases public read"
ON public.proposal_v2_phases FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.proposals_v2 p
  WHERE p.id = proposal_id
    AND p.share_token IS NOT NULL
    AND (p.share_expires_at IS NULL OR p.share_expires_at > now())
));

GRANT SELECT ON public.proposal_v2_sections TO anon;
GRANT SELECT ON public.proposal_v2_line_items TO anon;
GRANT SELECT ON public.proposal_v2_phases TO anon;

-- Portal view tracking
CREATE TABLE IF NOT EXISTS public.proposal_v2_portal_views (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  proposal_id UUID NOT NULL REFERENCES public.proposals_v2(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  share_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  action TEXT NOT NULL DEFAULT 'view',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.proposal_v2_portal_views TO anon, authenticated;
GRANT ALL ON public.proposal_v2_portal_views TO service_role;

ALTER TABLE public.proposal_v2_portal_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "portal_views anon insert" ON public.proposal_v2_portal_views;
CREATE POLICY "portal_views anon insert"
ON public.proposal_v2_portal_views FOR INSERT TO anon, authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.proposals_v2 p
  WHERE p.id = proposal_id AND p.share_token = share_token
    AND (p.share_expires_at IS NULL OR p.share_expires_at > now())
));

DROP POLICY IF EXISTS "portal_views tenant select" ON public.proposal_v2_portal_views;
CREATE POLICY "portal_views tenant select"
ON public.proposal_v2_portal_views FOR SELECT TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE INDEX IF NOT EXISTS idx_proposal_v2_portal_views_proposal ON public.proposal_v2_portal_views(proposal_id);
