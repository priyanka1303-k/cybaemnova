
ALTER TABLE public.hr_employees
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS middle_name text,
  ADD COLUMN IF NOT EXISTS last_name text,
  ADD COLUMN IF NOT EXISTS preferred_name text,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS blood_group text,
  ADD COLUMN IF NOT EXISTS nationality text,
  ADD COLUMN IF NOT EXISTS marital_status text,
  ADD COLUMN IF NOT EXISTS passport_number text,
  ADD COLUMN IF NOT EXISTS driving_license text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS emergency_contact_relation text,
  ADD COLUMN IF NOT EXISTS personal_email text,
  ADD COLUMN IF NOT EXISTS personal_mobile text,
  ADD COLUMN IF NOT EXISTS permanent_address jsonb,
  ADD COLUMN IF NOT EXISTS current_address jsonb,
  ADD COLUMN IF NOT EXISTS office_address jsonb,
  ADD COLUMN IF NOT EXISTS confirmation_date date,
  ADD COLUMN IF NOT EXISTS probation_end_date date,
  ADD COLUMN IF NOT EXISTS employee_type text,
  ADD COLUMN IF NOT EXISTS employment_category text,
  ADD COLUMN IF NOT EXISTS work_mode text,
  ADD COLUMN IF NOT EXISTS branch text,
  ADD COLUMN IF NOT EXISTS team text,
  ADD COLUMN IF NOT EXISTS grade text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS secondary_manager_id uuid;

-- Generic table builder pattern
CREATE TABLE IF NOT EXISTS public.hr_employee_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  institution text,
  degree text,
  specialization text,
  start_year int,
  passing_year int,
  grade text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_education TO authenticated;
GRANT ALL ON public.hr_employee_education TO service_role;
ALTER TABLE public.hr_employee_education ENABLE ROW LEVEL SECURITY;
CREATE POLICY "edu_tenant_all" ON public.hr_employee_education FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  company text,
  designation text,
  start_date date,
  end_date date,
  duration_months int,
  skills_used text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_experience TO authenticated;
GRANT ALL ON public.hr_employee_experience TO service_role;
ALTER TABLE public.hr_employee_experience ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exp_tenant_all" ON public.hr_employee_experience FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_dependents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  name text NOT NULL,
  relation text,
  date_of_birth date,
  contact_number text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_dependents TO authenticated;
GRANT ALL ON public.hr_employee_dependents TO service_role;
ALTER TABLE public.hr_employee_dependents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dep_tenant_all" ON public.hr_employee_dependents FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  category text DEFAULT 'technical',
  proficiency text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_skills TO authenticated;
GRANT ALL ON public.hr_employee_skills TO service_role;
ALTER TABLE public.hr_employee_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "skill_tenant_all" ON public.hr_employee_skills FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  certificate_name text NOT NULL,
  issuing_authority text,
  issued_date date,
  expiry_date date,
  certificate_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_certifications TO authenticated;
GRANT ALL ON public.hr_employee_certifications TO service_role;
ALTER TABLE public.hr_employee_certifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cert_tenant_all" ON public.hr_employee_certifications FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_category text DEFAULT 'personal',
  document_name text,
  document_url text,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_documents TO authenticated;
GRANT ALL ON public.hr_employee_documents TO service_role;
ALTER TABLE public.hr_employee_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "doc_tenant_all" ON public.hr_employee_documents FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_training (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  training_name text NOT NULL,
  training_date date,
  duration_hours numeric,
  status text DEFAULT 'completed',
  certificate_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_training TO authenticated;
GRANT ALL ON public.hr_employee_training TO service_role;
ALTER TABLE public.hr_employee_training ENABLE ROW LEVEL SECURITY;
CREATE POLICY "train_tenant_all" ON public.hr_employee_training FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  review_period text,
  review_date date,
  kpi_score numeric,
  rating text,
  goals jsonb,
  achievements text,
  manager_feedback text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_performance TO authenticated;
GRANT ALL ON public.hr_employee_performance TO service_role;
ALTER TABLE public.hr_employee_performance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perf_tenant_all" ON public.hr_employee_performance FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TABLE IF NOT EXISTS public.hr_employee_salary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  ctc numeric(14,2),
  basic numeric(14,2),
  hra numeric(14,2),
  allowances numeric(14,2),
  deductions numeric(14,2),
  net_pay numeric(14,2),
  structure jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_salary TO authenticated;
GRANT ALL ON public.hr_employee_salary TO service_role;
ALTER TABLE public.hr_employee_salary ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sal_tenant_all" ON public.hr_employee_salary FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid())) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
