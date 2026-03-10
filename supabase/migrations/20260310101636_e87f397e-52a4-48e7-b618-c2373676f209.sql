
-- Add new columns to hr_candidates for interview & offer management
ALTER TABLE public.hr_candidates
  ADD COLUMN IF NOT EXISTS resume_url TEXT,
  ADD COLUMN IF NOT EXISTS interview_type TEXT DEFAULT 'hr',
  ADD COLUMN IF NOT EXISTS interviewer_id UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS rating INT,
  ADD COLUMN IF NOT EXISTS offer_letter_url TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Interviews table
CREATE TABLE public.hr_interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id) ON DELETE CASCADE NOT NULL,
  job_opening_id UUID REFERENCES public.job_openings(id) ON DELETE CASCADE NOT NULL,
  interview_type TEXT NOT NULL DEFAULT 'hr',
  interview_date TIMESTAMPTZ,
  interviewer_id UUID REFERENCES public.profiles(id),
  interviewer_name TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  feedback TEXT,
  rating INT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Onboarding checklist table
CREATE TABLE public.hr_onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id) ON DELETE CASCADE NOT NULL,
  task_name TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES public.profiles(id),
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Employee master record
CREATE TABLE public.hr_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id),
  employee_code TEXT,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  department TEXT,
  designation TEXT,
  reporting_manager_id UUID REFERENCES public.profiles(id),
  joining_date DATE,
  salary NUMERIC(12,2),
  employment_status TEXT NOT NULL DEFAULT 'active',
  exit_date DATE,
  exit_reason TEXT,
  notice_period_days INT,
  exit_interview_done BOOLEAN DEFAULT false,
  final_settlement_done BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Employee referrals
CREATE TABLE public.hr_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  referred_by UUID REFERENCES public.profiles(id) NOT NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id),
  candidate_name TEXT NOT NULL,
  candidate_email TEXT,
  candidate_phone TEXT,
  job_opening_id UUID REFERENCES public.job_openings(id),
  referral_status TEXT NOT NULL DEFAULT 'submitted',
  reward_amount NUMERIC(10,2),
  reward_paid BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add salary_min and salary_max to job_openings
ALTER TABLE public.job_openings
  ADD COLUMN IF NOT EXISTS salary_min NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS salary_max NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS required_skills TEXT,
  ADD COLUMN IF NOT EXISTS experience_min NUMERIC(4,1),
  ADD COLUMN IF NOT EXISTS experience_max NUMERIC(4,1),
  ADD COLUMN IF NOT EXISTS hiring_manager_id UUID REFERENCES public.profiles(id);

-- Enable RLS on new tables
ALTER TABLE public.hr_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_onboarding_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_referrals ENABLE ROW LEVEL SECURITY;

-- RLS: hr_interviews
CREATE POLICY "hr_interviews_select" ON public.hr_interviews FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_interviews_insert" ON public.hr_interviews FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_interviews_update" ON public.hr_interviews FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_interviews_delete" ON public.hr_interviews FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin')));

-- RLS: hr_onboarding_tasks
CREATE POLICY "hr_onboarding_select" ON public.hr_onboarding_tasks FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_onboarding_insert" ON public.hr_onboarding_tasks FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_onboarding_update" ON public.hr_onboarding_tasks FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- RLS: hr_employees
CREATE POLICY "hr_employees_select" ON public.hr_employees FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_employees_insert" ON public.hr_employees FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_employees_update" ON public.hr_employees FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_employees_delete" ON public.hr_employees FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin')));

-- RLS: hr_referrals
CREATE POLICY "hr_referrals_select" ON public.hr_referrals FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_referrals_insert" ON public.hr_referrals FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_referrals_update" ON public.hr_referrals FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
