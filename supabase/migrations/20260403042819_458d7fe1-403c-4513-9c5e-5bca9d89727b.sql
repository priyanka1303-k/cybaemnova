
-- 1. Interview Feedback System
CREATE TABLE public.hr_interview_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  interview_id UUID REFERENCES public.hr_interviews(id) ON DELETE SET NULL,
  job_opening_id UUID REFERENCES public.job_openings(id) ON DELETE SET NULL,
  interviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  interviewer_name TEXT NOT NULL,
  round_type TEXT NOT NULL DEFAULT 'screening',
  interview_date DATE,
  technical_skills INTEGER CHECK (technical_skills >= 1 AND technical_skills <= 5),
  communication INTEGER CHECK (communication >= 1 AND communication <= 5),
  problem_solving INTEGER CHECK (problem_solving >= 1 AND problem_solving <= 5),
  culture_fit INTEGER CHECK (culture_fit >= 1 AND culture_fit <= 5),
  overall_rating NUMERIC(3,2),
  strengths TEXT,
  weaknesses TEXT,
  comments TEXT,
  recommendation TEXT NOT NULL DEFAULT 'hold' CHECK (recommendation IN ('strong_hire', 'hire', 'hold', 'reject')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_interview_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hr_feedback_select" ON public.hr_interview_feedback FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "hr_feedback_insert" ON public.hr_interview_feedback FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "hr_feedback_update" ON public.hr_interview_feedback FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "hr_feedback_delete" ON public.hr_interview_feedback FOR DELETE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- 2. Offer Letter Templates
CREATE TABLE public.hr_offer_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  template_name TEXT NOT NULL,
  template_content TEXT NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_offer_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_offer_templates_all" ON public.hr_offer_templates FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- 3. Offer Letters
CREATE TABLE public.hr_offer_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  job_opening_id UUID REFERENCES public.job_openings(id) ON DELETE SET NULL,
  template_id UUID REFERENCES public.hr_offer_templates(id) ON DELETE SET NULL,
  candidate_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department TEXT,
  salary_ctc NUMERIC(15,2),
  joining_date DATE,
  location TEXT,
  reporting_manager TEXT,
  letter_content TEXT,
  letter_pdf_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired')),
  sent_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_offer_letters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_offer_letters_all" ON public.hr_offer_letters FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- 4. Onboarding Documents
CREATE TABLE public.hr_onboarding_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID NOT NULL REFERENCES public.hr_candidates(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES public.hr_employees(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT,
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_onboarding_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_onboarding_docs_all" ON public.hr_onboarding_documents FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

-- 5. Enhance existing tables
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS reporting_manager TEXT;
ALTER TABLE public.hr_employees ADD COLUMN IF NOT EXISTS reporting_manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.hr_onboarding_tasks ADD COLUMN IF NOT EXISTS assigned_to TEXT DEFAULT 'HR';
ALTER TABLE public.hr_onboarding_tasks ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
ALTER TABLE public.hr_onboarding_tasks ADD COLUMN IF NOT EXISTS notes TEXT;

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.hr_interview_feedback;
ALTER PUBLICATION supabase_realtime ADD TABLE public.hr_offer_letters;
