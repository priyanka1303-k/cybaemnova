
CREATE TABLE public.appraisal_360_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL,
  reviewer_relationship TEXT NOT NULL CHECK (reviewer_relationship IN ('peer','subordinate','cross_functional','external')),
  is_anonymous BOOLEAN NOT NULL DEFAULT true,
  ratings JSONB NOT NULL DEFAULT '{}'::jsonb,
  strengths TEXT,
  improvements TEXT,
  overall_score NUMERIC(4,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','submitted')),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (appraisal_id, reviewer_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_360_feedback TO authenticated;
GRANT ALL ON public.appraisal_360_feedback TO service_role;
ALTER TABLE public.appraisal_360_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reviewer manages own 360 feedback"
  ON public.appraisal_360_feedback FOR ALL TO authenticated
  USING (reviewer_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (reviewer_id = auth.uid() AND tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "hr managers view tenant 360 feedback"
  ON public.appraisal_360_feedback FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
      OR public.has_role(auth.uid(),'branch_manager'::app_role)
      OR public.has_role(auth.uid(),'sales_manager'::app_role)
      OR public.has_role(auth.uid(),'delivery_manager'::app_role)
      OR public.has_role(auth.uid(),'operations_manager'::app_role)
    )
  );

CREATE TABLE public.appraisal_ai_summaries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  summary TEXT,
  strengths JSONB DEFAULT '[]'::jsonb,
  improvement_areas JSONB DEFAULT '[]'::jsonb,
  training_recommendations JSONB DEFAULT '[]'::jsonb,
  promotion_readiness TEXT,
  risk_flags JSONB DEFAULT '[]'::jsonb,
  model TEXT,
  generated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_ai_summaries TO authenticated;
GRANT ALL ON public.appraisal_ai_summaries TO service_role;
ALTER TABLE public.appraisal_ai_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant view ai summaries"
  ON public.appraisal_ai_summaries FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "hr manage ai summaries"
  ON public.appraisal_ai_summaries FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  );

CREATE TABLE public.appraisal_succession_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  position_title TEXT NOT NULL,
  readiness_level TEXT NOT NULL DEFAULT 'developing' CHECK (readiness_level IN ('ready_now','ready_1yr','ready_2yr','developing','not_suitable')),
  performance_score NUMERIC(4,2),
  potential_score NUMERIC(4,2),
  successor_for UUID,
  development_actions TEXT,
  notes TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appraisal_succession_plans TO authenticated;
GRANT ALL ON public.appraisal_succession_plans TO service_role;
ALTER TABLE public.appraisal_succession_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hr managers manage succession"
  ON public.appraisal_succession_plans FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
      OR public.has_role(auth.uid(),'branch_manager'::app_role)
      OR public.has_role(auth.uid(),'operations_manager'::app_role)
    )
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'super_admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role)
    )
  );

CREATE TRIGGER trg_appraisal_360_updated BEFORE UPDATE ON public.appraisal_360_feedback FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_appraisal_ai_summary_updated BEFORE UPDATE ON public.appraisal_ai_summaries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_appraisal_succession_updated BEFORE UPDATE ON public.appraisal_succession_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_appraisal_360_appraisal ON public.appraisal_360_feedback(appraisal_id);
CREATE INDEX idx_appraisal_ai_appraisal ON public.appraisal_ai_summaries(appraisal_id);
CREATE INDEX idx_appraisal_succession_emp ON public.appraisal_succession_plans(employee_id);
