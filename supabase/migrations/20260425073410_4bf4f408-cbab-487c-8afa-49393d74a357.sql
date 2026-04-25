
-- Application status enum-like via text (kept flexible)
CREATE TABLE IF NOT EXISTS public.hr_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  form_slug text NOT NULL DEFAULT 'internship',
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  college text,
  degree text,
  role text,
  status text NOT NULL DEFAULT 'applied',
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  source text DEFAULT 'public_form',
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_applications_tenant ON public.hr_applications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_hr_applications_status ON public.hr_applications(status);
CREATE INDEX IF NOT EXISTS idx_hr_applications_email ON public.hr_applications(email);
CREATE INDEX IF NOT EXISTS idx_hr_applications_created ON public.hr_applications(created_at DESC);

CREATE TABLE IF NOT EXISTS public.hr_application_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.hr_applications(id) ON DELETE CASCADE,
  question_key text NOT NULL,
  question_label text,
  answer_text text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hr_application_answers_app ON public.hr_application_answers(application_id);

CREATE TABLE IF NOT EXISTS public.hr_application_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  application_id uuid NOT NULL REFERENCES public.hr_applications(id) ON DELETE CASCADE,
  score numeric(5,2),
  notes text,
  evaluated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hr_application_assessments_app ON public.hr_application_assessments(application_id);

CREATE TABLE IF NOT EXISTS public.hr_application_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  form_slug text NOT NULL DEFAULT 'internship',
  enabled boolean NOT NULL DEFAULT true,
  title text DEFAULT 'Internship Application',
  description text DEFAULT 'Apply for our internship program',
  default_assignee uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  email_subject text DEFAULT 'Application Received',
  email_body text DEFAULT 'Hi {{name}},\n\nThank you for applying. Our HR team will review your application and get back to you shortly.\n\nBest regards,\nHR Team',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, form_slug)
);

-- updated_at triggers
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_hr_applications_updated ON public.hr_applications;
CREATE TRIGGER trg_hr_applications_updated BEFORE UPDATE ON public.hr_applications
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_hr_application_settings_updated ON public.hr_application_settings;
CREATE TRIGGER trg_hr_application_settings_updated BEFORE UPDATE ON public.hr_application_settings
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Enable RLS
ALTER TABLE public.hr_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_application_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_application_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_application_settings ENABLE ROW LEVEL SECURITY;

-- Tenant members can read/manage applications
CREATE POLICY "tenant_members_select_applications" ON public.hr_applications
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_members_update_applications" ON public.hr_applications
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_admin_delete_applications" ON public.hr_applications
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin'::app_role) OR public.has_role(auth.uid(),'tenant_admin'::app_role)));

-- Answers
CREATE POLICY "tenant_members_select_answers" ON public.hr_application_answers
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.hr_applications a
                 WHERE a.id = application_id AND a.tenant_id = public.get_user_tenant_id(auth.uid())));

-- Assessments
CREATE POLICY "tenant_members_select_assessments" ON public.hr_application_assessments
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_members_insert_assessments" ON public.hr_application_assessments
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_members_update_assessments" ON public.hr_application_assessments
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Settings
CREATE POLICY "tenant_members_select_settings" ON public.hr_application_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "tenant_admin_manage_settings" ON public.hr_application_settings
  FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin'::app_role) OR public.has_role(auth.uid(),'tenant_admin'::app_role)))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin'::app_role) OR public.has_role(auth.uid(),'tenant_admin'::app_role)));

-- Public read (anonymous) for settings only — needed to render the public form
CREATE POLICY "public_read_enabled_settings" ON public.hr_application_settings
  FOR SELECT TO anon
  USING (enabled = true);

-- Public submission RPC (SECURITY DEFINER) so anon users can insert into hr_applications/answers
-- without being able to read them back.
CREATE OR REPLACE FUNCTION public.submit_public_application(
  p_tenant_id uuid,
  p_form_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_college text,
  p_degree text,
  p_role text,
  p_answers jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app_id uuid;
  v_setting public.hr_application_settings%ROWTYPE;
  v_recent_count int;
  v_answer jsonb;
BEGIN
  -- Validate inputs
  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Invalid name';
  END IF;
  IF p_email IS NULL OR p_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'Invalid email';
  END IF;
  IF p_phone IS NULL OR length(regexp_replace(p_phone,'[^0-9]','','g')) < 7 THEN
    RAISE EXCEPTION 'Invalid phone';
  END IF;

  -- Load settings
  SELECT * INTO v_setting FROM public.hr_application_settings
   WHERE tenant_id = p_tenant_id AND form_slug = COALESCE(p_form_slug,'internship')
   LIMIT 1;

  IF v_setting.id IS NOT NULL AND v_setting.enabled = false THEN
    RAISE EXCEPTION 'Applications are currently closed';
  END IF;

  -- Basic rate-limit: max 3 submissions per email per hour
  SELECT count(*) INTO v_recent_count
    FROM public.hr_applications
   WHERE tenant_id = p_tenant_id
     AND email = lower(p_email)
     AND created_at > now() - interval '1 hour';
  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'Too many submissions. Please try again later.';
  END IF;

  INSERT INTO public.hr_applications(
    tenant_id, form_slug, full_name, email, phone, college, degree, role, status, assigned_to
  ) VALUES (
    p_tenant_id, COALESCE(p_form_slug,'internship'),
    trim(p_full_name), lower(p_email), p_phone,
    p_college, p_degree, p_role,
    'applied',
    v_setting.default_assignee
  )
  RETURNING id INTO v_app_id;

  IF p_answers IS NOT NULL AND jsonb_typeof(p_answers) = 'array' THEN
    FOR v_answer IN SELECT * FROM jsonb_array_elements(p_answers) LOOP
      INSERT INTO public.hr_application_answers(application_id, question_key, question_label, answer_text)
      VALUES (
        v_app_id,
        COALESCE(v_answer->>'question_key','unknown'),
        v_answer->>'question_label',
        v_answer->>'answer'
      );
    END LOOP;
  END IF;

  RETURN v_app_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_public_application(uuid,text,text,text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_application(uuid,text,text,text,text,text,text,text,jsonb) TO anon, authenticated;
