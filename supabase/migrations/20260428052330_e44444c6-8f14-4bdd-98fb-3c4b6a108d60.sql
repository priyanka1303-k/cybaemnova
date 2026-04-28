
-- 1. Add resume_url to hr_applications
ALTER TABLE public.hr_applications ADD COLUMN IF NOT EXISTS resume_url text;

-- 2. Add application_id link on hr_candidates
ALTER TABLE public.hr_candidates ADD COLUMN IF NOT EXISTS application_id uuid REFERENCES public.hr_applications(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS hr_candidates_application_id_uidx ON public.hr_candidates(application_id) WHERE application_id IS NOT NULL;

-- 3. Public bucket for applicant resumes (public read so HR can view via URL)
INSERT INTO storage.buckets (id, name, public)
VALUES ('applicant-resumes', 'applicant-resumes', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Public can upload to applicant-resumes (anonymous applications)
DROP POLICY IF EXISTS "Public can upload applicant resumes" ON storage.objects;
CREATE POLICY "Public can upload applicant resumes"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'applicant-resumes');

DROP POLICY IF EXISTS "Public can view applicant resumes" ON storage.objects;
CREATE POLICY "Public can view applicant resumes"
ON storage.objects FOR SELECT
USING (bucket_id = 'applicant-resumes');

-- 4. Allow public RPC to also accept resume_url - we'll just UPDATE after submission via a small SECURITY DEFINER function
CREATE OR REPLACE FUNCTION public.attach_application_resume(p_application_id uuid, p_resume_url text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.hr_applications
  SET resume_url = p_resume_url, updated_at = now()
  WHERE id = p_application_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.attach_application_resume(uuid, text) TO anon, authenticated;

-- 5. Sync trigger: when an application becomes shortlisted/selected/interview/hired,
--    create or update a matching candidate row.
CREATE OR REPLACE FUNCTION public.sync_application_to_candidate()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_candidate_id uuid;
  v_job_opening_id uuid;
  v_recruitment_status text;
BEGIN
  -- Only act on shortlisted / interview / selected / hired
  IF NEW.status NOT IN ('shortlisted','interview','selected','hired') THEN
    RETURN NEW;
  END IF;

  -- Map application status -> recruitment_status
  v_recruitment_status := CASE NEW.status
    WHEN 'shortlisted' THEN 'shortlisted'
    WHEN 'interview'  THEN 'interview_scheduled'
    WHEN 'selected'   THEN 'offer_made'
    WHEN 'hired'      THEN 'hired'
    ELSE 'shortlisted'
  END;

  -- Find existing candidate already linked
  SELECT id, job_opening_id INTO v_candidate_id, v_job_opening_id
  FROM public.hr_candidates
  WHERE application_id = NEW.id
  LIMIT 1;

  IF v_candidate_id IS NOT NULL THEN
    UPDATE public.hr_candidates
    SET recruitment_status = v_recruitment_status,
        full_name = NEW.full_name,
        email = NEW.email,
        phone = NEW.phone,
        resume_url = COALESCE(NEW.resume_url, resume_url),
        updated_at = now()
    WHERE id = v_candidate_id;
    RETURN NEW;
  END IF;

  -- Find a job opening (best-effort match by role name within tenant; fallback to first open)
  SELECT id INTO v_job_opening_id
  FROM public.job_openings
  WHERE tenant_id = NEW.tenant_id
    AND (LOWER(title) = LOWER(COALESCE(NEW.role,'')) OR title ILIKE '%' || COALESCE(NEW.role,'') || '%')
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_job_opening_id IS NULL THEN
    SELECT id INTO v_job_opening_id
    FROM public.job_openings
    WHERE tenant_id = NEW.tenant_id
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  -- Skip if tenant has no job openings at all
  IF v_job_opening_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.hr_candidates (
    tenant_id, job_opening_id, application_id,
    full_name, email, phone, source, recruitment_status,
    resume_url, education
  ) VALUES (
    NEW.tenant_id, v_job_opening_id, NEW.id,
    NEW.full_name, NEW.email, NEW.phone, 'application_form', v_recruitment_status,
    NEW.resume_url, NULLIF(TRIM(COALESCE(NEW.degree,'') || CASE WHEN NEW.college IS NOT NULL THEN ' • ' || NEW.college ELSE '' END), '')
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_application_to_candidate ON public.hr_applications;
CREATE TRIGGER trg_sync_application_to_candidate
AFTER INSERT OR UPDATE OF status ON public.hr_applications
FOR EACH ROW
EXECUTE FUNCTION public.sync_application_to_candidate();

-- 6. Reverse sync: when a candidate's recruitment_status updates, reflect on linked application
CREATE OR REPLACE FUNCTION public.sync_candidate_to_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app_status text;
BEGIN
  IF NEW.application_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.recruitment_status IS NOT DISTINCT FROM OLD.recruitment_status THEN RETURN NEW; END IF;

  v_app_status := CASE NEW.recruitment_status
    WHEN 'shortlisted'         THEN 'shortlisted'
    WHEN 'interview_scheduled' THEN 'interview'
    WHEN 'interview_completed' THEN 'interview'
    WHEN 'offer_made'          THEN 'selected'
    WHEN 'offer_accepted'      THEN 'selected'
    WHEN 'hired'               THEN 'hired'
    WHEN 'rejected'            THEN 'rejected'
    ELSE NULL
  END;

  IF v_app_status IS NOT NULL THEN
    UPDATE public.hr_applications
    SET status = v_app_status, updated_at = now()
    WHERE id = NEW.application_id AND status IS DISTINCT FROM v_app_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_candidate_to_application ON public.hr_candidates;
CREATE TRIGGER trg_sync_candidate_to_application
AFTER UPDATE OF recruitment_status ON public.hr_candidates
FOR EACH ROW
EXECUTE FUNCTION public.sync_candidate_to_application();
