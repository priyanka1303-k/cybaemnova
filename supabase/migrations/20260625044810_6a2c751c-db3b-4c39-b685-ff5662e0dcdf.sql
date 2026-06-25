
-- Self-Appraisal & Performance Management — Phase 1 schema

-- Status enum
DO $$ BEGIN
  CREATE TYPE public.appraisal_status AS ENUM (
    'draft','self_submitted','manager_reviewed','dept_head_reviewed',
    'hr_reviewed','final_approved','acknowledged','revision_required','rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Cycles
CREATE TABLE IF NOT EXISTS public.appraisal_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- draft | active | closed
  description TEXT,
  department_ids UUID[] DEFAULT NULL, -- null = all
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_cycles TO authenticated;
GRANT ALL ON public.appraisal_cycles TO service_role;
ALTER TABLE public.appraisal_cycles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read cycles" ON public.appraisal_cycles FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr manage cycles" ON public.appraisal_cycles FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Templates
CREATE TABLE IF NOT EXISTS public.appraisal_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  department_key TEXT, -- e.g. 'software','it_support','sales','hr','finance', etc; null = generic
  sections JSONB NOT NULL DEFAULT '{}'::jsonb, -- toggles + custom items per section
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_templates TO authenticated;
GRANT ALL ON public.appraisal_templates TO service_role;
ALTER TABLE public.appraisal_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read templates" ON public.appraisal_templates FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "hr manage templates" ON public.appraisal_templates FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Appraisals (per employee per cycle)
CREATE TABLE IF NOT EXISTS public.appraisals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  cycle_id UUID NOT NULL REFERENCES public.appraisal_cycles(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.appraisal_templates(id) ON DELETE SET NULL,
  employee_user_id UUID NOT NULL, -- profiles.id
  employee_hr_id UUID, -- hr_employees.id (optional)
  department_key TEXT,
  designation TEXT,
  manager_user_id UUID,
  dept_head_user_id UUID,
  status public.appraisal_status NOT NULL DEFAULT 'draft',
  self_score NUMERIC(5,2),
  manager_score NUMERIC(5,2),
  dept_head_score NUMERIC(5,2),
  hr_score NUMERIC(5,2),
  attendance_score NUMERIC(5,2),
  learning_score NUMERIC(5,2),
  final_score NUMERIC(5,2),
  final_rating TEXT, -- e.g. 'Outstanding','Exceeds','Meets','Needs Improvement','Unsatisfactory'
  promotion_recommended BOOLEAN DEFAULT FALSE,
  increment_recommended_pct NUMERIC(5,2),
  manager_strengths TEXT,
  manager_improvements TEXT,
  manager_comments TEXT,
  dept_head_comments TEXT,
  hr_comments TEXT,
  ceo_comments TEXT,
  employee_acknowledgement TEXT,
  acknowledged_at TIMESTAMPTZ,
  self_submitted_at TIMESTAMPTZ,
  manager_reviewed_at TIMESTAMPTZ,
  dept_head_reviewed_at TIMESTAMPTZ,
  hr_reviewed_at TIMESTAMPTZ,
  final_approved_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cycle_id, employee_user_id)
);
CREATE INDEX IF NOT EXISTS idx_appraisals_employee ON public.appraisals(employee_user_id);
CREATE INDEX IF NOT EXISTS idx_appraisals_manager ON public.appraisals(manager_user_id);
CREATE INDEX IF NOT EXISTS idx_appraisals_cycle ON public.appraisals(cycle_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisals TO authenticated;
GRANT ALL ON public.appraisals TO service_role;
ALTER TABLE public.appraisals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "appraisal self read" ON public.appraisals FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (employee_user_id = auth.uid()
      OR manager_user_id = auth.uid()
      OR dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)));

CREATE POLICY "appraisal hr insert" ON public.appraisals FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)));

CREATE POLICY "appraisal stakeholder update" ON public.appraisals FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (employee_user_id = auth.uid()
      OR manager_user_id = auth.uid()
      OR dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "appraisal hr delete" ON public.appraisals FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)));

-- Responses (per competency / item)
CREATE TABLE IF NOT EXISTS public.appraisal_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  section_key TEXT NOT NULL,
  item_key TEXT NOT NULL,
  item_label TEXT,
  self_rating NUMERIC(3,1),
  self_comment TEXT,
  manager_rating NUMERIC(3,1),
  manager_comment TEXT,
  evidence_urls TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (appraisal_id, section_key, item_key)
);
CREATE INDEX IF NOT EXISTS idx_appraisal_responses_appraisal ON public.appraisal_responses(appraisal_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_responses TO authenticated;
GRANT ALL ON public.appraisal_responses TO service_role;
ALTER TABLE public.appraisal_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "appraisal_responses access" ON public.appraisal_responses FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.appraisals a WHERE a.id = appraisal_id
    AND a.tenant_id = public.get_user_tenant_id(auth.uid())
    AND (a.employee_user_id = auth.uid() OR a.manager_user_id = auth.uid()
      OR a.dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role))))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Goals / KRAs
CREATE TABLE IF NOT EXISTS public.appraisal_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  goal_title TEXT NOT NULL,
  target TEXT,
  achievement TEXT,
  completion_pct NUMERIC(5,2),
  business_impact TEXT,
  evidence_url TEXT,
  manager_rating NUMERIC(3,1),
  weight NUMERIC(5,2),
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_appraisal_goals_appraisal ON public.appraisal_goals(appraisal_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_goals TO authenticated;
GRANT ALL ON public.appraisal_goals TO service_role;
ALTER TABLE public.appraisal_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "appraisal_goals access" ON public.appraisal_goals FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.appraisals a WHERE a.id = appraisal_id
    AND a.tenant_id = public.get_user_tenant_id(auth.uid())
    AND (a.employee_user_id = auth.uid() OR a.manager_user_id = auth.uid()
      OR a.dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role))))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Activity log
CREATE TABLE IF NOT EXISTS public.appraisal_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  actor_id UUID,
  action TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_appraisal_log_appraisal ON public.appraisal_activity_log(appraisal_id);
GRANT SELECT, INSERT ON public.appraisal_activity_log TO authenticated;
GRANT ALL ON public.appraisal_activity_log TO service_role;
ALTER TABLE public.appraisal_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "appraisal_log read" ON public.appraisal_activity_log FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.appraisals a WHERE a.id = appraisal_id
    AND a.tenant_id = public.get_user_tenant_id(auth.uid())
    AND (a.employee_user_id = auth.uid() OR a.manager_user_id = auth.uid()
      OR a.dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role))));
CREATE POLICY "appraisal_log insert" ON public.appraisal_activity_log FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_appraisal_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_appraisals_uat ON public.appraisals;
CREATE TRIGGER trg_appraisals_uat BEFORE UPDATE ON public.appraisals
  FOR EACH ROW EXECUTE FUNCTION public.set_appraisal_updated_at();

DROP TRIGGER IF EXISTS trg_appraisal_cycles_uat ON public.appraisal_cycles;
CREATE TRIGGER trg_appraisal_cycles_uat BEFORE UPDATE ON public.appraisal_cycles
  FOR EACH ROW EXECUTE FUNCTION public.set_appraisal_updated_at();

DROP TRIGGER IF EXISTS trg_appraisal_templates_uat ON public.appraisal_templates;
CREATE TRIGGER trg_appraisal_templates_uat BEFORE UPDATE ON public.appraisal_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_appraisal_updated_at();

DROP TRIGGER IF EXISTS trg_appraisal_responses_uat ON public.appraisal_responses;
CREATE TRIGGER trg_appraisal_responses_uat BEFORE UPDATE ON public.appraisal_responses
  FOR EACH ROW EXECUTE FUNCTION public.set_appraisal_updated_at();

DROP TRIGGER IF EXISTS trg_appraisal_goals_uat ON public.appraisal_goals;
CREATE TRIGGER trg_appraisal_goals_uat BEFORE UPDATE ON public.appraisal_goals
  FOR EACH ROW EXECUTE FUNCTION public.set_appraisal_updated_at();
