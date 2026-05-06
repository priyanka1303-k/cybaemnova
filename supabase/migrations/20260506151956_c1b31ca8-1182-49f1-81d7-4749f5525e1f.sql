
-- KNOWLEDGE BASE
CREATE TABLE public.knowledge_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  title text NOT NULL,
  slug text,
  content text NOT NULL DEFAULT '',
  category text,
  tags text[] DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft', -- draft, published, archived
  visibility text NOT NULL DEFAULT 'internal', -- internal, public
  views_count integer NOT NULL DEFAULT 0,
  helpful_count integer NOT NULL DEFAULT 0,
  created_by uuid,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_kb_tenant ON public.knowledge_articles(tenant_id, status);
CREATE INDEX idx_kb_search ON public.knowledge_articles USING gin (to_tsvector('english', title || ' ' || coalesce(content,'')));

ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant view KB" ON public.knowledge_articles FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Managers manage KB" ON public.knowledge_articles FOR ALL
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
  has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role)
  OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'operations_manager'::app_role)
  OR has_role(auth.uid(),'support_engineer'::app_role)
))
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_kb_updated BEFORE UPDATE ON public.knowledge_articles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- CHANGE REQUESTS
CREATE TABLE public.change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cr_number text NOT NULL,
  title text NOT NULL,
  description text,
  change_type text NOT NULL DEFAULT 'standard', -- standard, normal, emergency
  risk_level text NOT NULL DEFAULT 'low', -- low, medium, high, critical
  status text NOT NULL DEFAULT 'draft', -- draft, pending_approval, approved, scheduled, in_progress, completed, rejected, rolled_back
  impact text,
  rollback_plan text,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  requested_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  related_ticket_ids uuid[] DEFAULT '{}',
  asset_ids uuid[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, cr_number)
);
CREATE INDEX idx_cr_tenant ON public.change_requests(tenant_id, status);

ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant view CR" ON public.change_requests FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Managers manage CR" ON public.change_requests FOR ALL
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
  has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role)
  OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'operations_manager'::app_role)
))
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_cr_updated BEFORE UPDATE ON public.change_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PROBLEM RECORDS
CREATE TABLE public.problem_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  problem_number text NOT NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'open', -- open, investigating, known_error, resolved, closed
  priority text NOT NULL DEFAULT 'medium',
  root_cause text,
  workaround text,
  resolution text,
  related_ticket_ids uuid[] DEFAULT '{}',
  assigned_to uuid,
  created_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, problem_number)
);
CREATE INDEX idx_problem_tenant ON public.problem_records(tenant_id, status);

ALTER TABLE public.problem_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant view problems" ON public.problem_records FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Managers manage problems" ON public.problem_records FOR ALL
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
  has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role)
  OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'operations_manager'::app_role)
  OR has_role(auth.uid(),'support_engineer'::app_role)
))
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_problem_updated BEFORE UPDATE ON public.problem_records
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ROUND-ROBIN ASSIGNMENT POOL
CREATE TABLE public.itsm_assignment_pool (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  category_id uuid REFERENCES public.ticket_categories(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  last_assigned_at timestamptz,
  assignment_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, category_id)
);
CREATE INDEX idx_pool_tenant ON public.itsm_assignment_pool(tenant_id, is_active);

ALTER TABLE public.itsm_assignment_pool ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant view pool" ON public.itsm_assignment_pool FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Managers manage pool" ON public.itsm_assignment_pool FOR ALL
USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
  has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'super_admin'::app_role)
  OR has_role(auth.uid(),'it_manager'::app_role) OR has_role(auth.uid(),'operations_manager'::app_role)
))
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- AUTO-ASSIGN TRIGGER
CREATE OR REPLACE FUNCTION public.auto_assign_ticket()
RETURNS TRIGGER AS $$
DECLARE
  pool_user uuid;
  pool_id uuid;
BEGIN
  IF NEW.assigned_to IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Try category-specific pool first
  SELECT id, user_id INTO pool_id, pool_user
  FROM public.itsm_assignment_pool
  WHERE tenant_id = NEW.tenant_id
    AND is_active = true
    AND (category_id = NEW.category_id OR (category_id IS NULL AND NEW.category_id IS NULL))
  ORDER BY (category_id IS NOT NULL) DESC, COALESCE(last_assigned_at, 'epoch'::timestamptz) ASC
  LIMIT 1;

  -- Fallback to any pool member
  IF pool_user IS NULL THEN
    SELECT id, user_id INTO pool_id, pool_user
    FROM public.itsm_assignment_pool
    WHERE tenant_id = NEW.tenant_id AND is_active = true
    ORDER BY COALESCE(last_assigned_at, 'epoch'::timestamptz) ASC
    LIMIT 1;
  END IF;

  IF pool_user IS NOT NULL THEN
    NEW.assigned_to := pool_user;
    NEW.status := 'assigned'::ticket_status;
    UPDATE public.itsm_assignment_pool
    SET last_assigned_at = now(), assignment_count = assignment_count + 1
    WHERE id = pool_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_auto_assign_ticket ON public.support_tickets;
CREATE TRIGGER trg_auto_assign_ticket
BEFORE INSERT ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.auto_assign_ticket();
