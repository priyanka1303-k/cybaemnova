
CREATE TABLE public.job_openings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  title TEXT NOT NULL,
  department TEXT,
  location TEXT,
  description TEXT,
  requirements TEXT,
  positions_count INT NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open',
  priority TEXT DEFAULT 'medium',
  created_by UUID REFERENCES public.profiles(id),
  assigned_hr UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE TABLE public.hr_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  job_opening_id UUID REFERENCES public.job_openings(id) ON DELETE CASCADE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  present_company TEXT,
  present_role TEXT,
  experience_years NUMERIC(4,1),
  expected_salary NUMERIC(12,2),
  source TEXT DEFAULT 'direct',
  recruitment_status TEXT NOT NULL DEFAULT 'application_received',
  interview_date TIMESTAMPTZ,
  interview_notes TEXT,
  offer_amount NUMERIC(12,2),
  offer_date TIMESTAMPTZ,
  joining_date TIMESTAMPTZ,
  remarks TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.hr_candidate_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  candidate_id UUID REFERENCES public.hr_candidates(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size BIGINT,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_candidate_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_openings_select" ON public.job_openings FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "job_openings_insert" ON public.job_openings FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "job_openings_update" ON public.job_openings FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "job_openings_delete" ON public.job_openings FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin')));

CREATE POLICY "hr_candidates_select" ON public.hr_candidates FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_candidates_insert" ON public.hr_candidates FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_candidates_update" ON public.hr_candidates FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_candidates_delete" ON public.hr_candidates FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin')));

CREATE POLICY "hr_candidate_docs_select" ON public.hr_candidate_documents FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_candidate_docs_insert" ON public.hr_candidate_documents FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr_candidate_docs_delete" ON public.hr_candidate_documents FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tenant_admin')));

INSERT INTO storage.buckets (id, name, public) VALUES ('hr-documents', 'hr-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "hr_docs_upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hr-documents');
CREATE POLICY "hr_docs_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hr-documents');
