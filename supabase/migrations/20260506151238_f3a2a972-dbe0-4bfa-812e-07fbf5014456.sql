
-- SLA Policies
CREATE TABLE public.sla_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  priority text NOT NULL,
  category_id uuid REFERENCES public.ticket_categories(id) ON DELETE SET NULL,
  response_hours integer NOT NULL DEFAULT 4,
  resolution_hours integer NOT NULL DEFAULT 24,
  business_hours_only boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_sla_policies_tenant ON public.sla_policies(tenant_id);
CREATE INDEX idx_sla_policies_priority ON public.sla_policies(priority, is_active);

ALTER TABLE public.sla_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view SLA policies"
ON public.sla_policies FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "IT managers can manage SLA policies"
ON public.sla_policies FOR ALL
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'super_admin'::app_role)
    OR has_role(auth.uid(), 'it_manager'::app_role)
    OR has_role(auth.uid(), 'operations_manager'::app_role)
  )
)
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- Escalation Rules
CREATE TABLE public.escalation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  priority text,
  trigger_type text NOT NULL DEFAULT 'sla_breach',
  threshold_percent integer NOT NULL DEFAULT 100,
  escalation_level integer NOT NULL DEFAULT 1,
  notify_user_ids uuid[] DEFAULT '{}',
  notify_role text,
  bump_priority boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_escalation_rules_tenant ON public.escalation_rules(tenant_id);

ALTER TABLE public.escalation_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view escalation rules"
ON public.escalation_rules FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "IT managers can manage escalation rules"
ON public.escalation_rules FOR ALL
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'super_admin'::app_role)
    OR has_role(auth.uid(), 'it_manager'::app_role)
    OR has_role(auth.uid(), 'operations_manager'::app_role)
  )
)
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- SLA Logs
CREATE TABLE public.ticket_sla_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  escalation_level integer DEFAULT 0,
  policy_id uuid REFERENCES public.sla_policies(id) ON DELETE SET NULL,
  rule_id uuid REFERENCES public.escalation_rules(id) ON DELETE SET NULL,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_sla_logs_ticket ON public.ticket_sla_logs(ticket_id, created_at DESC);
CREATE INDEX idx_ticket_sla_logs_tenant ON public.ticket_sla_logs(tenant_id);

ALTER TABLE public.ticket_sla_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view SLA logs"
ON public.ticket_sla_logs FOR SELECT
USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "System can insert SLA logs"
ON public.ticket_sla_logs FOR INSERT
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_sla_policies_updated
BEFORE UPDATE ON public.sla_policies
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_escalation_rules_updated
BEFORE UPDATE ON public.escalation_rules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Apply SLA on ticket insert / priority/category change
CREATE OR REPLACE FUNCTION public.apply_ticket_sla()
RETURNS TRIGGER AS $$
DECLARE
  policy_record RECORD;
  resp_hrs integer;
  resol_hrs integer;
  prio text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.priority = OLD.priority AND NEW.category_id IS NOT DISTINCT FROM OLD.category_id THEN
    RETURN NEW;
  END IF;

  prio := NEW.priority::text;

  SELECT * INTO policy_record
  FROM public.sla_policies
  WHERE tenant_id = NEW.tenant_id
    AND is_active = true
    AND priority = prio
    AND (category_id IS NULL OR category_id = NEW.category_id)
  ORDER BY (category_id IS NOT NULL) DESC, created_at DESC
  LIMIT 1;

  IF policy_record.id IS NOT NULL THEN
    resp_hrs := policy_record.response_hours;
    resol_hrs := policy_record.resolution_hours;
  ELSE
    resp_hrs := CASE prio
      WHEN 'critical' THEN 1
      WHEN 'high' THEN 4
      WHEN 'medium' THEN 8
      ELSE 24 END;
    resol_hrs := CASE prio
      WHEN 'critical' THEN 4
      WHEN 'high' THEN 24
      WHEN 'medium' THEN 48
      ELSE 72 END;
  END IF;

  NEW.response_sla_hours := resp_hrs;
  NEW.sla_hours := resol_hrs;
  NEW.sla_deadline := COALESCE(NEW.created_at, now()) + (resol_hrs || ' hours')::interval;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_apply_ticket_sla ON public.support_tickets;
CREATE TRIGGER trg_apply_ticket_sla
BEFORE INSERT OR UPDATE OF priority, category_id ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.apply_ticket_sla();

CREATE OR REPLACE FUNCTION public.log_ticket_created_sla()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.ticket_sla_logs (tenant_id, ticket_id, event_type, details)
  VALUES (NEW.tenant_id, NEW.id, 'created', jsonb_build_object(
    'priority', NEW.priority,
    'sla_deadline', NEW.sla_deadline,
    'response_hours', NEW.response_sla_hours
  ));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_log_ticket_created ON public.support_tickets;
CREATE TRIGGER trg_log_ticket_created
AFTER INSERT ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.log_ticket_created_sla();

CREATE OR REPLACE FUNCTION public.scan_ticket_sla_breaches()
RETURNS jsonb AS $$
DECLARE
  ticket_rec RECORD;
  rule_rec RECORD;
  breached_count integer := 0;
  escalated_count integer := 0;
BEGIN
  FOR ticket_rec IN
    SELECT * FROM public.support_tickets
    WHERE status NOT IN ('resolved', 'closed', 'cancelled')
      AND sla_deadline IS NOT NULL
      AND sla_deadline < now()
      AND (sla_breached = false OR sla_breached IS NULL)
  LOOP
    UPDATE public.support_tickets
    SET sla_breached = true,
        escalation_level = COALESCE(escalation_level, 0) + 1
    WHERE id = ticket_rec.id;

    INSERT INTO public.ticket_sla_logs (tenant_id, ticket_id, event_type, escalation_level, details)
    VALUES (ticket_rec.tenant_id, ticket_rec.id, 'resolution_breached',
            COALESCE(ticket_rec.escalation_level, 0) + 1,
            jsonb_build_object('deadline', ticket_rec.sla_deadline, 'priority', ticket_rec.priority));

    breached_count := breached_count + 1;

    FOR rule_rec IN
      SELECT * FROM public.escalation_rules
      WHERE tenant_id = ticket_rec.tenant_id
        AND is_active = true
        AND (priority IS NULL OR priority = ticket_rec.priority::text)
    LOOP
      IF rule_rec.bump_priority THEN
        UPDATE public.support_tickets
        SET priority = (CASE ticket_rec.priority::text
          WHEN 'low' THEN 'medium'
          WHEN 'medium' THEN 'high'
          WHEN 'high' THEN 'critical'
          ELSE ticket_rec.priority::text END)::ticket_priority
        WHERE id = ticket_rec.id AND priority = ticket_rec.priority;
      END IF;

      INSERT INTO public.ticket_sla_logs (tenant_id, ticket_id, event_type, rule_id, escalation_level, details)
      VALUES (ticket_rec.tenant_id, ticket_rec.id, 'escalated', rule_rec.id,
              rule_rec.escalation_level,
              jsonb_build_object('rule', rule_rec.name, 'notify_users', rule_rec.notify_user_ids));

      escalated_count := escalated_count + 1;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('breached', breached_count, 'escalated', escalated_count, 'scanned_at', now());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
