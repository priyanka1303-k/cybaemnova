
CREATE OR REPLACE FUNCTION public.submit_public_application(
  p_tenant_id uuid,
  p_form_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_college text,
  p_degree text,
  p_role text,
  p_answers jsonb,
  p_role_id uuid DEFAULT NULL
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
  v_role_name text := p_role;
BEGIN
  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN RAISE EXCEPTION 'Invalid name'; END IF;
  IF p_email IS NULL OR p_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF p_phone IS NULL OR length(regexp_replace(p_phone,'[^0-9]','','g')) < 7 THEN RAISE EXCEPTION 'Invalid phone'; END IF;

  SELECT * INTO v_setting FROM public.hr_application_settings
   WHERE tenant_id = p_tenant_id AND form_slug = COALESCE(p_form_slug,'internship') LIMIT 1;
  IF v_setting.id IS NOT NULL AND v_setting.enabled = false THEN RAISE EXCEPTION 'Applications are currently closed'; END IF;

  SELECT count(*) INTO v_recent_count FROM public.hr_applications
   WHERE tenant_id = p_tenant_id AND email = lower(p_email) AND created_at > now() - interval '1 hour';
  IF v_recent_count >= 3 THEN RAISE EXCEPTION 'Too many submissions. Please try again later.'; END IF;

  -- Resolve role name from role_id when provided
  IF p_role_id IS NOT NULL AND (v_role_name IS NULL OR length(trim(v_role_name)) = 0) THEN
    SELECT name INTO v_role_name FROM public.hr_application_roles WHERE id = p_role_id AND tenant_id = p_tenant_id;
  END IF;

  INSERT INTO public.hr_applications(
    tenant_id, form_slug, full_name, email, phone, college, degree, role, role_id, status, assigned_to
  ) VALUES (
    p_tenant_id, COALESCE(p_form_slug,'internship'),
    trim(p_full_name), lower(p_email), p_phone,
    p_college, p_degree, v_role_name, p_role_id,
    'applied', v_setting.default_assignee
  ) RETURNING id INTO v_app_id;

  IF p_answers IS NOT NULL AND jsonb_typeof(p_answers) = 'array' THEN
    FOR v_answer IN SELECT * FROM jsonb_array_elements(p_answers) LOOP
      INSERT INTO public.hr_application_answers(application_id, question_key, question_label, answer_text)
      VALUES (v_app_id,
        COALESCE(v_answer->>'question_key','unknown'),
        v_answer->>'question_label',
        v_answer->>'answer');
    END LOOP;
  END IF;

  RETURN v_app_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_public_application(uuid,text,text,text,text,text,text,text,jsonb,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_application(uuid,text,text,text,text,text,text,text,jsonb,uuid) TO anon, authenticated;
