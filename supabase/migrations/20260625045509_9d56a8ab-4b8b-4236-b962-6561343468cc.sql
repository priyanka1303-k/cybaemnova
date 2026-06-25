
CREATE TABLE IF NOT EXISTS public.appraisal_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  appraisal_id UUID NOT NULL REFERENCES public.appraisals(id) ON DELETE CASCADE,
  signer_user_id UUID NOT NULL,
  signer_name TEXT,
  role TEXT NOT NULL, -- employee | manager | dept_head | hr | ceo
  signature_data_url TEXT NOT NULL,
  signed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE (appraisal_id, role)
);
CREATE INDEX IF NOT EXISTS idx_appraisal_sig_app ON public.appraisal_signatures(appraisal_id);
GRANT SELECT, INSERT ON public.appraisal_signatures TO authenticated;
GRANT ALL ON public.appraisal_signatures TO service_role;
ALTER TABLE public.appraisal_signatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sig read via appraisal" ON public.appraisal_signatures FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.appraisals a WHERE a.id = appraisal_id
    AND a.tenant_id = public.get_user_tenant_id(auth.uid())
    AND (a.employee_user_id = auth.uid() OR a.manager_user_id = auth.uid()
      OR a.dept_head_user_id = auth.uid()
      OR public.has_role(auth.uid(),'admin'::app_role)
      OR public.has_role(auth.uid(),'tenant_admin'::app_role)
      OR public.has_role(auth.uid(),'founder'::app_role)
      OR public.has_role(auth.uid(),'hr_executive'::app_role))));

CREATE POLICY "sig self insert" ON public.appraisal_signatures FOR INSERT TO authenticated
  WITH CHECK (signer_user_id = auth.uid()
    AND tenant_id = public.get_user_tenant_id(auth.uid())
    AND EXISTS (SELECT 1 FROM public.appraisals a WHERE a.id = appraisal_id
      AND a.tenant_id = public.get_user_tenant_id(auth.uid())));
