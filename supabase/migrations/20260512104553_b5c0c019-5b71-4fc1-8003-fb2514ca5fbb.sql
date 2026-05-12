-- 1. Extend hr_candidates
ALTER TABLE public.hr_candidates
  ADD COLUMN IF NOT EXISTS current_salary NUMERIC,
  ADD COLUMN IF NOT EXISTS notice_period_days INT,
  ADD COLUMN IF NOT EXISTS skills_tags TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS preferred_locations TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS source_detail TEXT,
  ADD COLUMN IF NOT EXISTS recruiter_id UUID,
  ADD COLUMN IF NOT EXISTS client_id UUID;

CREATE INDEX IF NOT EXISTS idx_hr_candidates_recruiter ON public.hr_candidates(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_hr_candidates_skills ON public.hr_candidates USING GIN(skills_tags);
CREATE INDEX IF NOT EXISTS idx_hr_candidates_email_lower ON public.hr_candidates(lower(email));
CREATE INDEX IF NOT EXISTS idx_hr_candidates_phone ON public.hr_candidates(phone);

-- 2. Extend existing hr_interview_feedback (add missing columns; keep existing shape)
ALTER TABLE public.hr_interview_feedback
  ADD COLUMN IF NOT EXISTS panelist_id UUID,
  ADD COLUMN IF NOT EXISTS panelist_name TEXT,
  ADD COLUMN IF NOT EXISTS rating INT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_by UUID;

-- 3. CLIENT SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.hr_client_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  application_id UUID,
  job_opening_id UUID,
  client_id UUID,
  client_name TEXT NOT NULL,
  recruiter_id UUID,
  submission_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'submitted',
  feedback TEXT,
  remarks TEXT,
  rounds_completed INT NOT NULL DEFAULT 0,
  selection_status TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_submissions_candidate ON public.hr_client_submissions(candidate_id);
CREATE INDEX IF NOT EXISTS idx_client_submissions_tenant ON public.hr_client_submissions(tenant_id);

ALTER TABLE public.hr_client_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenant_read_client_submissions" ON public.hr_client_submissions;
CREATE POLICY "tenant_read_client_submissions" ON public.hr_client_submissions
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "tenant_insert_client_submissions" ON public.hr_client_submissions;
CREATE POLICY "tenant_insert_client_submissions" ON public.hr_client_submissions
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "tenant_update_client_submissions" ON public.hr_client_submissions;
CREATE POLICY "tenant_update_client_submissions" ON public.hr_client_submissions
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "admin_delete_client_submissions" ON public.hr_client_submissions;
CREATE POLICY "admin_delete_client_submissions" ON public.hr_client_submissions
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- 4. CANDIDATE DUPLICATES
CREATE TABLE IF NOT EXISTS public.hr_candidate_duplicates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  primary_candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  duplicate_candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  match_type TEXT NOT NULL,
  similarity_score NUMERIC,
  status TEXT NOT NULL DEFAULT 'pending',
  resolved_by UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (primary_candidate_id, duplicate_candidate_id)
);

ALTER TABLE public.hr_candidate_duplicates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenant_read_dupes" ON public.hr_candidate_duplicates;
CREATE POLICY "tenant_read_dupes" ON public.hr_candidate_duplicates
  FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "tenant_insert_dupes" ON public.hr_candidate_duplicates;
CREATE POLICY "tenant_insert_dupes" ON public.hr_candidate_duplicates
  FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "tenant_update_dupes" ON public.hr_candidate_duplicates;
CREATE POLICY "tenant_update_dupes" ON public.hr_candidate_duplicates
  FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- 5. CANDIDATE STAGES
CREATE TABLE IF NOT EXISTS public.hr_candidate_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  stage_key TEXT NOT NULL,
  label TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  color TEXT DEFAULT 'slate',
  is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, stage_key)
);

ALTER TABLE public.hr_candidate_stages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone_read_stages" ON public.hr_candidate_stages;
CREATE POLICY "anyone_read_stages" ON public.hr_candidate_stages
  FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "admin_manage_stages" ON public.hr_candidate_stages;
CREATE POLICY "admin_manage_stages" ON public.hr_candidate_stages
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin'));

INSERT INTO public.hr_candidate_stages (tenant_id, stage_key, label, display_order, color, is_terminal) VALUES
  (NULL, 'applied', 'Applied', 1, 'blue', FALSE),
  (NULL, 'screening', 'Screening', 2, 'purple', FALSE),
  (NULL, 'shortlisted', 'Shortlisted', 3, 'cyan', FALSE),
  (NULL, 'interview', 'Interview', 4, 'amber', FALSE),
  (NULL, 'client_round', 'Client Round', 5, 'violet', FALSE),
  (NULL, 'offered', 'Offered', 6, 'indigo', FALSE),
  (NULL, 'joined', 'Joined', 7, 'green', TRUE),
  (NULL, 'rejected', 'Rejected', 8, 'red', TRUE)
ON CONFLICT (tenant_id, stage_key) DO NOTHING;

-- 6. RECRUITER PERFORMANCE VIEW
CREATE OR REPLACE VIEW public.hr_recruiter_performance AS
SELECT
  c.tenant_id,
  COALESCE(c.recruiter_id, c.created_by) AS recruiter_id,
  COUNT(*)::int AS candidates_sourced,
  COUNT(*) FILTER (WHERE c.recruitment_status IN ('interview_scheduled','interview_completed','technical_round','hr_round'))::int AS interviews,
  COUNT(*) FILTER (WHERE c.recruitment_status IN ('offer_sent','candidate_selected'))::int AS offers,
  COUNT(*) FILTER (WHERE c.recruitment_status IN ('offer_accepted','onboarding_in_progress','onboarding_completed'))::int AS joined,
  COUNT(*) FILTER (WHERE c.recruitment_status = 'rejected')::int AS rejected,
  CASE WHEN COUNT(*) > 0
    THEN ROUND(100.0 * COUNT(*) FILTER (WHERE c.recruitment_status IN ('offer_accepted','onboarding_in_progress','onboarding_completed')) / COUNT(*), 1)
    ELSE 0 END AS conversion_rate
FROM public.hr_candidates c
WHERE COALESCE(c.recruiter_id, c.created_by) IS NOT NULL
GROUP BY c.tenant_id, COALESCE(c.recruiter_id, c.created_by);

DROP TRIGGER IF EXISTS trg_client_submissions_updated_at ON public.hr_client_submissions;
CREATE TRIGGER trg_client_submissions_updated_at
  BEFORE UPDATE ON public.hr_client_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();