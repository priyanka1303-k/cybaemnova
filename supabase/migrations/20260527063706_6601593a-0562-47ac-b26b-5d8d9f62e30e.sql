
-- 1. Extend field_service_visits
ALTER TABLE public.field_service_visits
  ADD COLUMN IF NOT EXISTS module_type TEXT,
  ADD COLUMN IF NOT EXISTS reference_id UUID,
  ADD COLUMN IF NOT EXISTS reference_label TEXT,
  ADD COLUMN IF NOT EXISTS project_id UUID,
  ADD COLUMN IF NOT EXISTS ticket_id UUID,
  ADD COLUMN IF NOT EXISTS candidate_id UUID,
  ADD COLUMN IF NOT EXISTS vendor_id UUID,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS approved_by UUID,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approval_notes TEXT,
  ADD COLUMN IF NOT EXISTS requires_approval BOOLEAN NOT NULL DEFAULT true;

-- Backfill existing rows
UPDATE public.field_service_visits
  SET approval_status = 'approved', requires_approval = false
  WHERE approval_status IS NULL OR (created_at < now() - interval '1 second' AND approval_status = 'pending');

-- Constraints
DO $$ BEGIN
  ALTER TABLE public.field_service_visits
    ADD CONSTRAINT field_service_visits_module_type_check
    CHECK (module_type IS NULL OR module_type = ANY (ARRAY['crm','itsm','amc','project','hr','vendor','audit','general']));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.field_service_visits
    ADD CONSTRAINT field_service_visits_approval_status_check
    CHECK (approval_status = ANY (ARRAY['pending','approved','rejected','escalated']));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_fsv_module ON public.field_service_visits(module_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_fsv_approval ON public.field_service_visits(tenant_id, approval_status);

-- 2. visit_approvals
CREATE TABLE IF NOT EXISTS public.visit_approvals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visit_id UUID NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action = ANY (ARRAY['submitted','approved','rejected','escalated','reassigned'])),
  actor_id UUID,
  actor_role TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.visit_approvals TO authenticated;
GRANT ALL ON public.visit_approvals TO service_role;

ALTER TABLE public.visit_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant users view visit_approvals" ON public.visit_approvals
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant users insert visit_approvals" ON public.visit_approvals
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_visit_approvals_visit ON public.visit_approvals(visit_id);
CREATE INDEX IF NOT EXISTS idx_visit_approvals_tenant ON public.visit_approvals(tenant_id);

-- 3. visit_attachments
CREATE TABLE IF NOT EXISTS public.visit_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visit_id UUID NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT,
  mime_type TEXT,
  size_bytes BIGINT,
  uploaded_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_attachments TO authenticated;
GRANT ALL ON public.visit_attachments TO service_role;

ALTER TABLE public.visit_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant users view visit_attachments" ON public.visit_attachments
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant users manage visit_attachments" ON public.visit_attachments
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_visit_attachments_visit ON public.visit_attachments(visit_id);

-- 4. approve_visit RPC
CREATE OR REPLACE FUNCTION public.approve_visit(
  p_visit_id UUID,
  p_approve BOOLEAN,
  p_notes TEXT DEFAULT NULL
) RETURNS public.field_service_visits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_visit public.field_service_visits;
  v_tenant UUID;
  v_role TEXT;
  v_is_mgr BOOLEAN;
  v_new_status TEXT;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.profiles WHERE id = auth.uid();
  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();
  v_is_mgr := v_role = ANY (ARRAY['admin','tenant_admin','founder','super_admin',
    'branch_manager','sales_manager','delivery_manager','project_manager',
    'operations_manager','marketing_manager','purchase_manager','finance_manager','hr_manager','it_manager']);

  IF NOT v_is_mgr THEN
    RAISE EXCEPTION 'Only managers or admins can approve visits';
  END IF;

  SELECT * INTO v_visit FROM public.field_service_visits WHERE id = p_visit_id AND tenant_id = v_tenant;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found in your workspace';
  END IF;

  v_new_status := CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END;

  UPDATE public.field_service_visits
     SET approval_status = v_new_status,
         approved_by = auth.uid(),
         approved_at = now(),
         approval_notes = COALESCE(p_notes, approval_notes),
         updated_at = now()
   WHERE id = p_visit_id
   RETURNING * INTO v_visit;

  INSERT INTO public.visit_approvals(visit_id, tenant_id, action, actor_id, actor_role, notes)
  VALUES (p_visit_id, v_tenant, v_new_status, auth.uid(), v_role, p_notes);

  RETURN v_visit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_visit(UUID, BOOLEAN, TEXT) TO authenticated;
