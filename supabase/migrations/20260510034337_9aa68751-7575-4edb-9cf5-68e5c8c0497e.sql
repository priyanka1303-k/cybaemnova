
-- Extend ticket_categories
ALTER TABLE public.ticket_categories
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS color text DEFAULT 'indigo',
  ADD COLUMN IF NOT EXISTS icon text,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS department_id uuid,
  ADD COLUMN IF NOT EXISTS team_id uuid,
  ADD COLUMN IF NOT EXISTS severity text,
  ADD COLUMN IF NOT EXISTS workflow_key text,
  ADD COLUMN IF NOT EXISTS requires_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dynamic_fields jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS ticket_categories_tenant_code_uniq
  ON public.ticket_categories (tenant_id, code) WHERE code IS NOT NULL;

-- Extend support_tickets
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS subcategory_id uuid REFERENCES public.ticket_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS response_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolution_due_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_tickets_category ON public.support_tickets(category_id);
CREATE INDEX IF NOT EXISTS idx_tickets_subcategory ON public.support_tickets(subcategory_id);

-- Ticket templates
CREATE TABLE IF NOT EXISTS public.ticket_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  category_id uuid REFERENCES public.ticket_categories(id) ON DELETE CASCADE,
  subcategory_id uuid REFERENCES public.ticket_categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  default_subject text,
  default_description text,
  default_priority ticket_priority DEFAULT 'medium',
  custom_fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ticket_templates_tenant ON public.ticket_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ticket_templates_category ON public.ticket_templates(category_id);

ALTER TABLE public.ticket_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenant_view_templates" ON public.ticket_templates;
CREATE POLICY "tenant_view_templates" ON public.ticket_templates
  FOR SELECT USING (tenant_id = get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "managers_manage_templates" ON public.ticket_templates;
CREATE POLICY "managers_manage_templates" ON public.ticket_templates
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'super_admin'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'it_manager'::app_role)
    OR has_role(auth.uid(), 'operations_manager'::app_role)
  ))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

DROP TRIGGER IF EXISTS update_ticket_templates_updated_at ON public.ticket_templates;
CREATE TRIGGER update_ticket_templates_updated_at
  BEFORE UPDATE ON public.ticket_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: apply category defaults + auto-assignment + SLA clock
CREATE OR REPLACE FUNCTION public.apply_ticket_category_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cat record;
  sub record;
  pool_user uuid;
  v_priority ticket_priority;
  v_sla_hours int;
  v_response_hours int;
BEGIN
  -- Resolve subcategory first (overrides category)
  IF NEW.subcategory_id IS NOT NULL THEN
    SELECT * INTO sub FROM public.ticket_categories WHERE id = NEW.subcategory_id;
    IF sub.id IS NOT NULL AND NEW.category_id IS NULL THEN
      NEW.category_id := sub.parent_id;
    END IF;
  END IF;

  IF NEW.category_id IS NOT NULL THEN
    SELECT * INTO cat FROM public.ticket_categories WHERE id = NEW.category_id;
  END IF;

  v_priority := COALESCE(NEW.priority, sub.default_priority, cat.default_priority, 'medium'::ticket_priority);
  v_sla_hours := COALESCE(NEW.sla_hours, sub.default_sla_hours, cat.default_sla_hours, 24);
  v_response_hours := COALESCE(NEW.response_sla_hours, sub.default_response_hours, cat.default_response_hours, 4);

  NEW.priority := v_priority;
  NEW.sla_hours := v_sla_hours;
  NEW.response_sla_hours := v_response_hours;

  IF NEW.sla_deadline IS NULL THEN
    NEW.sla_deadline := NEW.created_at + (v_sla_hours || ' hours')::interval;
  END IF;
  IF NEW.resolution_due_at IS NULL THEN
    NEW.resolution_due_at := NEW.sla_deadline;
  END IF;
  IF NEW.response_due_at IS NULL THEN
    NEW.response_due_at := NEW.created_at + (v_response_hours || ' hours')::interval;
  END IF;

  -- Auto-assign via pool round-robin if unassigned
  IF NEW.assigned_to IS NULL AND NEW.category_id IS NOT NULL THEN
    SELECT user_id INTO pool_user
    FROM public.itsm_assignment_pool
    WHERE tenant_id = NEW.tenant_id
      AND is_active = true
      AND (category_id = NEW.category_id OR category_id IS NULL)
    ORDER BY (category_id = NEW.category_id) DESC NULLS LAST,
             COALESCE(last_assigned_at, '1970-01-01'::timestamptz) ASC,
             assignment_count ASC
    LIMIT 1;

    IF pool_user IS NOT NULL THEN
      NEW.assigned_to := pool_user;
      IF NEW.status = 'open' THEN NEW.status := 'in_progress'; END IF;

      UPDATE public.itsm_assignment_pool
      SET last_assigned_at = now(),
          assignment_count = assignment_count + 1
      WHERE tenant_id = NEW.tenant_id AND user_id = pool_user
        AND (category_id = NEW.category_id OR category_id IS NULL);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_apply_ticket_category_defaults ON public.support_tickets;
CREATE TRIGGER trg_apply_ticket_category_defaults
  BEFORE INSERT ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.apply_ticket_category_defaults();
