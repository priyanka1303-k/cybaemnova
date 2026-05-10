
-- Extend change_requests
ALTER TABLE public.change_requests
  ADD COLUMN IF NOT EXISTS change_category text DEFAULT 'infrastructure',
  ADD COLUMN IF NOT EXISTS business_justification text,
  ADD COLUMN IF NOT EXISTS implementation_plan text,
  ADD COLUMN IF NOT EXISTS test_plan text,
  ADD COLUMN IF NOT EXISTS communication_plan text,
  ADD COLUMN IF NOT EXISTS risk_score integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cab_required boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS release_id uuid,
  ADD COLUMN IF NOT EXISTS implementer_id uuid,
  ADD COLUMN IF NOT EXISTS implemented_at timestamptz,
  ADD COLUMN IF NOT EXISTS post_review_notes text;

-- Extend problem_records
ALTER TABLE public.problem_records
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS impact text DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS urgency text DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS known_error_id uuid,
  ADD COLUMN IF NOT EXISTS rca_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS five_whys jsonb DEFAULT '[]'::jsonb;

-- CAB members
CREATE TABLE IF NOT EXISTS public.change_advisory_board (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member',
  expertise text,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_cab_tenant ON public.change_advisory_board(tenant_id, is_active);

-- Change approvals
CREATE TABLE IF NOT EXISTS public.change_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  change_request_id uuid NOT NULL REFERENCES public.change_requests(id) ON DELETE CASCADE,
  approver_id uuid NOT NULL,
  approval_role text DEFAULT 'cab_member',
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','rejected','abstain')),
  comments text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chg_appr_cr ON public.change_approvals(change_request_id);
CREATE INDEX IF NOT EXISTS idx_chg_appr_tenant ON public.change_approvals(tenant_id, decision);

-- Risk assessments
CREATE TABLE IF NOT EXISTS public.change_risk_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  change_request_id uuid NOT NULL REFERENCES public.change_requests(id) ON DELETE CASCADE,
  business_impact integer DEFAULT 1 CHECK (business_impact BETWEEN 1 AND 5),
  technical_complexity integer DEFAULT 1 CHECK (technical_complexity BETWEEN 1 AND 5),
  rollback_difficulty integer DEFAULT 1 CHECK (rollback_difficulty BETWEEN 1 AND 5),
  user_count_affected integer DEFAULT 0,
  downtime_required_minutes integer DEFAULT 0,
  computed_score integer GENERATED ALWAYS AS (business_impact * technical_complexity * rollback_difficulty) STORED,
  notes text,
  assessed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_risk_cr ON public.change_risk_assessments(change_request_id);

-- Known Errors (KEDB)
CREATE TABLE IF NOT EXISTS public.known_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  ke_number text NOT NULL,
  title text NOT NULL,
  description text,
  symptoms text,
  workaround text,
  permanent_fix text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','resolved','retired')),
  category text,
  affected_ci_ids uuid[] DEFAULT '{}',
  problem_id uuid REFERENCES public.problem_records(id) ON DELETE SET NULL,
  published_to_kb boolean DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, ke_number)
);
CREATE INDEX IF NOT EXISTS idx_ke_tenant ON public.known_errors(tenant_id, status);

-- Releases
CREATE TABLE IF NOT EXISTS public.releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  release_number text NOT NULL,
  name text NOT NULL,
  description text,
  release_type text NOT NULL DEFAULT 'minor' CHECK (release_type IN ('major','minor','patch','hotfix','emergency')),
  status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning','approved','in_development','testing','ready','deploying','deployed','rolled_back','cancelled')),
  scheduled_at timestamptz,
  deployed_at timestamptz,
  release_manager_id uuid,
  rollback_plan text,
  release_notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, release_number)
);
CREATE INDEX IF NOT EXISTS idx_releases_tenant ON public.releases(tenant_id, status);

-- Release deployment log
CREATE TABLE IF NOT EXISTS public.release_deployments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  release_id uuid NOT NULL REFERENCES public.releases(id) ON DELETE CASCADE,
  environment text NOT NULL DEFAULT 'production',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','success','failed','rolled_back')),
  started_at timestamptz,
  completed_at timestamptz,
  deployer_id uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rel_dep_release ON public.release_deployments(release_id);

-- Add FK now that releases exists
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_cr_release') THEN
    ALTER TABLE public.change_requests
      ADD CONSTRAINT fk_cr_release FOREIGN KEY (release_id) REFERENCES public.releases(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Updated_at triggers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_ke_updated') THEN
    CREATE TRIGGER trg_ke_updated BEFORE UPDATE ON public.known_errors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_releases_updated') THEN
    CREATE TRIGGER trg_releases_updated BEFORE UPDATE ON public.releases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Auto-promote CR to approved when all required CAB approvals are in
CREATE OR REPLACE FUNCTION public.check_cr_approval_consensus()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_total int; v_approved int; v_rejected int;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE decision='approved'), count(*) FILTER (WHERE decision='rejected')
    INTO v_total, v_approved, v_rejected
    FROM public.change_approvals WHERE change_request_id = NEW.change_request_id;
  IF v_total > 0 AND v_rejected > 0 THEN
    UPDATE public.change_requests SET status='rejected' WHERE id=NEW.change_request_id AND status='pending_approval';
  ELSIF v_total > 0 AND v_approved = v_total THEN
    UPDATE public.change_requests SET status='approved', approved_at=now(), approved_by=NEW.approver_id
      WHERE id=NEW.change_request_id AND status='pending_approval';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_check_cr_approval ON public.change_approvals;
CREATE TRIGGER trg_check_cr_approval AFTER INSERT OR UPDATE ON public.change_approvals
  FOR EACH ROW WHEN (NEW.decision <> 'pending') EXECUTE FUNCTION public.check_cr_approval_consensus();

-- Auto-create KEDB when problem moves to known_error
CREATE OR REPLACE FUNCTION public.auto_create_known_error()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF NEW.status='known_error' AND (OLD.status IS DISTINCT FROM NEW.status) AND NEW.known_error_id IS NULL THEN
    INSERT INTO public.known_errors (tenant_id, ke_number, title, description, symptoms, workaround, problem_id, category, created_by)
    VALUES (NEW.tenant_id,
      'KE-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
      NEW.title, NEW.description, NEW.description, NEW.workaround, NEW.id, NEW.category, NEW.created_by)
    RETURNING id INTO v_id;
    NEW.known_error_id := v_id;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_auto_kedb ON public.problem_records;
CREATE TRIGGER trg_auto_kedb BEFORE UPDATE ON public.problem_records
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_known_error();

-- Mark linked CRs as implemented when release is deployed
CREATE OR REPLACE FUNCTION public.sync_release_to_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status='deployed' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE public.change_requests
      SET status='completed', implemented_at=COALESCE(implemented_at, now())
      WHERE release_id = NEW.id AND status NOT IN ('completed','rejected','rolled_back');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_sync_release ON public.releases;
CREATE TRIGGER trg_sync_release AFTER UPDATE ON public.releases
  FOR EACH ROW EXECUTE FUNCTION public.sync_release_to_changes();

-- RLS
ALTER TABLE public.change_advisory_board ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_risk_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.known_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_deployments ENABLE ROW LEVEL SECURITY;

-- CAB
DROP POLICY IF EXISTS "Tenant view CAB" ON public.change_advisory_board;
CREATE POLICY "Tenant view CAB" ON public.change_advisory_board FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Managers manage CAB" ON public.change_advisory_board;
CREATE POLICY "Managers manage CAB" ON public.change_advisory_board USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Approvals: CAB members and managers can vote
DROP POLICY IF EXISTS "Tenant view approvals" ON public.change_approvals;
CREATE POLICY "Tenant view approvals" ON public.change_approvals FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Approvers vote" ON public.change_approvals;
CREATE POLICY "Approvers vote" ON public.change_approvals USING (tenant_id = get_user_tenant_id(auth.uid()) AND (approver_id = auth.uid() OR has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Risk
DROP POLICY IF EXISTS "Tenant view risk" ON public.change_risk_assessments;
CREATE POLICY "Tenant view risk" ON public.change_risk_assessments FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Managers manage risk" ON public.change_risk_assessments;
CREATE POLICY "Managers manage risk" ON public.change_risk_assessments USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'support_engineer'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- KEDB: visible to all tenant members; managers + engineers manage
DROP POLICY IF EXISTS "Tenant view KE" ON public.known_errors;
CREATE POLICY "Tenant view KE" ON public.known_errors FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Engineers manage KE" ON public.known_errors;
CREATE POLICY "Engineers manage KE" ON public.known_errors USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'support_engineer'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Releases
DROP POLICY IF EXISTS "Tenant view releases" ON public.releases;
CREATE POLICY "Tenant view releases" ON public.releases FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Managers manage releases" ON public.releases;
CREATE POLICY "Managers manage releases" ON public.releases USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'operations_manager'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Release deployments
DROP POLICY IF EXISTS "Tenant view deployments" ON public.release_deployments;
CREATE POLICY "Tenant view deployments" ON public.release_deployments FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));
DROP POLICY IF EXISTS "Managers manage deployments" ON public.release_deployments;
CREATE POLICY "Managers manage deployments" ON public.release_deployments USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role) OR has_role(auth.uid(),'it_manager'::app_role)))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));
