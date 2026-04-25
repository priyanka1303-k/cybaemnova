
-- Roles table
CREATE TABLE IF NOT EXISTS public.hr_application_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'active', -- active | inactive
  is_default boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_hr_app_roles_tenant ON public.hr_application_roles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_hr_app_roles_status ON public.hr_application_roles(status);

-- Questions per role
CREATE TABLE IF NOT EXISTS public.hr_application_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  role_id uuid NOT NULL REFERENCES public.hr_application_roles(id) ON DELETE CASCADE,
  section text DEFAULT 'Assessment',
  question_key text NOT NULL,
  question_text text NOT NULL,
  type text NOT NULL DEFAULT 'textarea', -- text | textarea | select | multiselect
  options jsonb DEFAULT '[]'::jsonb,
  placeholder text,
  is_required boolean NOT NULL DEFAULT false,
  min_length int DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hr_app_qs_role ON public.hr_application_questions(role_id);
CREATE INDEX IF NOT EXISTS idx_hr_app_qs_tenant ON public.hr_application_questions(tenant_id);

-- Link applications -> role
ALTER TABLE public.hr_applications
  ADD COLUMN IF NOT EXISTS role_id uuid REFERENCES public.hr_application_roles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_hr_applications_role_id ON public.hr_applications(role_id);

-- Updated_at triggers
DROP TRIGGER IF EXISTS trg_hr_app_roles_updated ON public.hr_application_roles;
CREATE TRIGGER trg_hr_app_roles_updated BEFORE UPDATE ON public.hr_application_roles
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_hr_app_qs_updated ON public.hr_application_questions;
CREATE TRIGGER trg_hr_app_qs_updated BEFORE UPDATE ON public.hr_application_questions
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS
ALTER TABLE public.hr_application_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_application_questions ENABLE ROW LEVEL SECURITY;

-- Public can read active roles + enabled questions (needed for unauthenticated apply page)
CREATE POLICY "public_read_active_roles" ON public.hr_application_roles
  FOR SELECT TO anon, authenticated
  USING (status = 'active');

CREATE POLICY "public_read_enabled_questions" ON public.hr_application_questions
  FOR SELECT TO anon, authenticated
  USING (enabled = true);

-- Tenant members manage roles
CREATE POLICY "tenant_members_insert_roles" ON public.hr_application_roles
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_members_update_roles" ON public.hr_application_roles
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_admin_delete_roles" ON public.hr_application_roles
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin'::app_role)
              OR public.has_role(auth.uid(),'tenant_admin'::app_role)
              OR public.has_role(auth.uid(),'hr_executive'::app_role)));

-- Tenant members manage questions
CREATE POLICY "tenant_members_insert_questions" ON public.hr_application_questions
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_members_update_questions" ON public.hr_application_questions
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant_members_delete_questions" ON public.hr_application_questions
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Seed default roles + a few starter questions for every existing tenant
DO $$
DECLARE
  t record;
  r_id uuid;
  default_roles text[][] := ARRAY[
    ARRAY['Digital Marketing','digital_marketing'],
    ARRAY['IT Support Engineer','it_support'],
    ARRAY['Sales','sales'],
    ARRAY['Marketing','marketing'],
    ARRAY['Graphic Designer','graphic_designer'],
    ARRAY['Software Developer','software_developer'],
    ARRAY['Network Engineer','network_engineer'],
    ARRAY['System Admin','system_admin'],
    ARRAY['HR Executive','hr_executive'],
    ARRAY['HR Admin','hr_admin'],
    ARRAY['HR Recruiter','hr_recruiter'],
    ARRAY['Accounts','accounts'],
    ARRAY['Other','other']
  ];
  i int;
BEGIN
  FOR t IN SELECT id FROM public.tenants LOOP
    FOR i IN 1..array_length(default_roles,1) LOOP
      INSERT INTO public.hr_application_roles (tenant_id, name, slug, sort_order, is_default)
      VALUES (t.id, default_roles[i][1], default_roles[i][2], i, default_roles[i][2]='other')
      ON CONFLICT (tenant_id, slug) DO NOTHING
      RETURNING id INTO r_id;

      IF r_id IS NOT NULL THEN
        -- Common starter questions for every role
        INSERT INTO public.hr_application_questions
          (tenant_id, role_id, section, question_key, question_text, type, is_required, sort_order, placeholder)
        VALUES
          (t.id, r_id, 'About You', 'why_role', 'Why are you applying for this role?', 'textarea', true, 1, 'Tell us what excites you'),
          (t.id, r_id, 'About You', 'experience', 'Briefly describe your relevant experience or projects', 'textarea', true, 2, NULL),
          (t.id, r_id, 'Logistics', 'availability', 'When can you start and for how long are you available?', 'text', true, 3, 'e.g. June 2026, 6 months'),
          (t.id, r_id, 'Logistics', 'portfolio', 'LinkedIn / Portfolio URL (optional)', 'text', false, 4, NULL);
        r_id := NULL;
      END IF;
    END LOOP;
  END LOOP;
END $$;
