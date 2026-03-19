
CREATE TABLE IF NOT EXISTS public.proposal_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID REFERENCES public.proposals(id) ON DELETE CASCADE NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  content JSONB DEFAULT '{}'::jsonb,
  amount NUMERIC DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.proposal_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant isolation for proposal_versions" ON public.proposal_versions
  FOR ALL USING (EXISTS (SELECT 1 FROM public.proposals WHERE id = proposal_id));
