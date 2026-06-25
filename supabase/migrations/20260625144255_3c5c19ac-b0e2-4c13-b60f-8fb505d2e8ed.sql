
-- 1) Extend hr_employees
ALTER TABLE public.hr_employees
  ADD COLUMN IF NOT EXISTS company_id uuid,
  ADD COLUMN IF NOT EXISTS business_unit text,
  ADD COLUMN IF NOT EXISTS job_role text,
  ADD COLUMN IF NOT EXISTS dept_head_id uuid,
  ADD COLUMN IF NOT EXISTS shift_id uuid,
  ADD COLUMN IF NOT EXISTS work_location text,
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS default_dashboard text,
  ADD COLUMN IF NOT EXISTS default_language text DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS time_zone text DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS module_access jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS role_assignments jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS provisioning_status text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS onboarding_status text DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS approval_workflow jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS ctc numeric,
  ADD COLUMN IF NOT EXISTS gross_salary numeric,
  ADD COLUMN IF NOT EXISTS basic_salary numeric,
  ADD COLUMN IF NOT EXISTS allowances numeric,
  ADD COLUMN IF NOT EXISTS pf_amount numeric,
  ADD COLUMN IF NOT EXISTS esic_amount numeric,
  ADD COLUMN IF NOT EXISTS professional_tax numeric,
  ADD COLUMN IF NOT EXISTS uan_number text,
  ADD COLUMN IF NOT EXISTS bank_details jsonb,
  ADD COLUMN IF NOT EXISTS tax_info jsonb,
  ADD COLUMN IF NOT EXISTS assigned_assets jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS provision_mode text DEFAULT 'magic_link',
  ADD COLUMN IF NOT EXISTS temp_password_hash text,
  ADD COLUMN IF NOT EXISTS hr_approved_by uuid,
  ADD COLUMN IF NOT EXISTS hr_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS dept_head_approved_by uuid,
  ADD COLUMN IF NOT EXISTS dept_head_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS it_provisioned_by uuid,
  ADD COLUMN IF NOT EXISTS it_provisioned_at timestamptz,
  ADD COLUMN IF NOT EXISTS activated_at timestamptz,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

ALTER TABLE public.hr_employee_documents
  ADD COLUMN IF NOT EXISTS expiry_date date,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS uploaded_by uuid;

CREATE UNIQUE INDEX IF NOT EXISTS hr_employees_tenant_username_key
  ON public.hr_employees (tenant_id, username) WHERE username IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS hr_employees_tenant_official_email_key
  ON public.hr_employees (tenant_id, lower(official_email)) WHERE official_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS hr_employees_profile_idx ON public.hr_employees (profile_id);
CREATE INDEX IF NOT EXISTS hr_employees_onboarding_status_idx ON public.hr_employees (tenant_id, onboarding_status);

-- 2) Audit trigger
CREATE OR REPLACE FUNCTION public.hr_employee_audit_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN v_action := 'employee_created';
  ELSIF TG_OP = 'UPDATE' THEN v_action := 'employee_updated';
  ELSE v_action := 'employee_deleted';
  END IF;
  BEGIN
    INSERT INTO public.audit_logs (tenant_id, user_id, action, entity_type, entity_id, old_values, new_values, metadata)
    VALUES (
      COALESCE(NEW.tenant_id, OLD.tenant_id), auth.uid(), v_action, 'hr_employee',
      COALESCE(NEW.id, OLD.id),
      CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
      CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END,
      jsonb_build_object('source', 'hr_employees_trigger')
    );
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN COALESCE(NEW, OLD);
END;
$$;
DROP TRIGGER IF EXISTS trg_hr_employee_audit ON public.hr_employees;
CREATE TRIGGER trg_hr_employee_audit
AFTER INSERT OR UPDATE OR DELETE ON public.hr_employees
FOR EACH ROW EXECUTE FUNCTION public.hr_employee_audit_trigger();

-- 3) HR -> profile sync (HR wins)
CREATE OR REPLACE FUNCTION public.sync_hr_employee_to_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.profile_id IS NULL THEN RETURN NEW; END IF;
  UPDATE public.profiles p SET
    full_name        = COALESCE(NEW.full_name, p.full_name),
    display_name     = COALESCE(NEW.preferred_name, NEW.full_name, p.display_name),
    email            = COALESCE(NEW.official_email, p.email),
    mobile           = COALESCE(NEW.personal_mobile, NEW.phone, p.mobile),
    department_id    = COALESCE(NEW.division_id, p.department_id),
    employee_title   = COALESCE(NEW.designation, p.employee_title),
    avatar_url       = COALESCE(NEW.photo_url, p.avatar_url),
    salary           = COALESCE(NEW.gross_salary, NEW.salary, p.salary),
    reports_to       = COALESCE(NEW.reporting_manager_id, p.reports_to),
    preferred_language = COALESCE(NEW.default_language, p.preferred_language),
    timezone         = COALESCE(NEW.time_zone, p.timezone),
    is_active        = CASE WHEN NEW.onboarding_status = 'active' THEN true
                            WHEN NEW.onboarding_status IN ('terminated','archived','inactive','resigned') THEN false
                            ELSE p.is_active END,
    user_status      = COALESCE(NEW.onboarding_status, p.user_status),
    updated_at       = now()
  WHERE p.id = NEW.profile_id;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sync_hr_to_profile ON public.hr_employees;
CREATE TRIGGER trg_sync_hr_to_profile
AFTER INSERT OR UPDATE ON public.hr_employees
FOR EACH ROW EXECUTE FUNCTION public.sync_hr_employee_to_profile();

-- 4) profile -> HR back-sync (fills NULLs only)
CREATE OR REPLACE FUNCTION public.sync_profile_to_hr_employee()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.hr_employees e SET
    full_name        = COALESCE(e.full_name, NEW.full_name),
    official_email   = COALESCE(e.official_email, NEW.email),
    phone            = COALESCE(e.phone, NEW.mobile),
    designation      = COALESCE(e.designation, NEW.employee_title),
    photo_url        = COALESCE(e.photo_url, NEW.avatar_url),
    reporting_manager_id = COALESCE(e.reporting_manager_id, NEW.reports_to),
    default_language = COALESCE(e.default_language, NEW.preferred_language),
    time_zone        = COALESCE(e.time_zone, NEW.timezone),
    updated_at       = now()
  WHERE e.profile_id = NEW.id;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_sync_profile_to_hr ON public.profiles;
CREATE TRIGGER trg_sync_profile_to_hr
AFTER UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_to_hr_employee();

-- 5) Document expiry view
CREATE OR REPLACE VIEW public.hr_documents_expiring_soon AS
SELECT d.*, e.full_name AS employee_name, e.tenant_id AS emp_tenant_id
FROM public.hr_employee_documents d
JOIN public.hr_employees e ON e.id = d.employee_id
WHERE d.expiry_date IS NOT NULL
  AND d.expiry_date BETWEEN now()::date AND (now()::date + INTERVAL '60 days');
GRANT SELECT ON public.hr_documents_expiring_soon TO authenticated;

-- 6) Onboarding dashboard counts view
CREATE OR REPLACE VIEW public.hr_onboarding_dashboard AS
SELECT
  tenant_id,
  COUNT(*) FILTER (WHERE onboarding_status = 'draft')             AS draft_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'pending_hr')        AS pending_hr_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'pending_approval')  AS pending_approval_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'pending_it')        AS pending_it_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'active')            AS active_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'notice_period')     AS notice_period_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'on_leave')          AS on_leave_count,
  COUNT(*) FILTER (WHERE onboarding_status = 'resigned')          AS resigned_count,
  COUNT(*) FILTER (WHERE joining_date >= (now() - INTERVAL '30 days')) AS new_joiners_30d,
  COUNT(*) FILTER (WHERE probation_end_date BETWEEN now()::date AND (now()::date + INTERVAL '30 days')) AS upcoming_confirmations
FROM public.hr_employees
GROUP BY tenant_id;
GRANT SELECT ON public.hr_onboarding_dashboard TO authenticated;
