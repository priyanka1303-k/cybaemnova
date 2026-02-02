-- =====================================================
-- UNIFIED AUTOMATION FRAMEWORK
-- =====================================================

-- 1. Main automation definitions
CREATE TABLE IF NOT EXISTS public.automations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  name TEXT NOT NULL,
  description TEXT,
  module TEXT NOT NULL CHECK (module IN ('prospect', 'lead', 'deal', 'delivery', 'client', 'incentive', 'finance', 'support')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('active', 'paused', 'draft', 'archived')),
  scope TEXT NOT NULL DEFAULT 'tenant' CHECK (scope IN ('user', 'team', 'branch', 'tenant')),
  scope_id UUID, -- user_id, team_id, or branch_id depending on scope
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  daily_limit INTEGER DEFAULT 100,
  executions_today INTEGER DEFAULT 0,
  last_executed_at TIMESTAMP WITH TIME ZONE,
  is_template BOOLEAN DEFAULT false,
  template_id UUID REFERENCES public.automations(id),
  created_by UUID NOT NULL,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Automation triggers
CREATE TABLE IF NOT EXISTS public.automation_triggers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID REFERENCES public.automations(id) ON DELETE CASCADE NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('time_based', 'event_based', 'ai_based')),
  trigger_event TEXT NOT NULL, -- 'lead_created', 'deal_stage_changed', 'no_activity', 'sla_breach', etc.
  trigger_config JSONB DEFAULT '{}'::jsonb, -- Additional config like delay, threshold
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Automation conditions (flexible rules)
CREATE TABLE IF NOT EXISTS public.automation_conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID REFERENCES public.automations(id) ON DELETE CASCADE NOT NULL,
  condition_group INTEGER DEFAULT 1, -- For AND/OR grouping
  field_path TEXT NOT NULL, -- e.g., 'lead.status', 'deal.amount', 'ai.lead_score'
  operator TEXT NOT NULL CHECK (operator IN ('equals', 'not_equals', 'greater_than', 'less_than', 'contains', 'not_contains', 'in', 'not_in', 'is_empty', 'is_not_empty', 'between')),
  value JSONB NOT NULL,
  logic_operator TEXT DEFAULT 'AND' CHECK (logic_operator IN ('AND', 'OR')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Automation actions
CREATE TABLE IF NOT EXISTS public.automation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID REFERENCES public.automations(id) ON DELETE CASCADE NOT NULL,
  action_order INTEGER NOT NULL DEFAULT 1,
  action_type TEXT NOT NULL, -- 'assign_lead', 'create_task', 'send_email', 'update_field', 'notify', 'ai_action'
  action_category TEXT NOT NULL CHECK (action_category IN ('sales', 'communication', 'delivery', 'finance', 'ai', 'system')),
  action_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Action-specific parameters
  delay_minutes INTEGER DEFAULT 0, -- Delay before execution
  stop_on_failure BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Automation execution logs
CREATE TABLE IF NOT EXISTS public.automation_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  automation_id UUID REFERENCES public.automations(id) ON DELETE SET NULL,
  automation_name TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  conditions_result JSONB, -- Which conditions matched
  actions_executed JSONB, -- Actions that ran
  status TEXT NOT NULL CHECK (status IN ('success', 'partial', 'failed', 'skipped')),
  error_message TEXT,
  execution_time_ms INTEGER,
  executed_by UUID, -- System user or triggered by
  affected_user_id UUID, -- User affected by the automation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. Automation templates (pre-built)
CREATE TABLE IF NOT EXISTS public.automation_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  module TEXT NOT NULL,
  category TEXT NOT NULL, -- 'sales_discipline', 'follow_up', 'sla', 'retention', 'finance'
  trigger_config JSONB NOT NULL,
  conditions_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  actions_config JSONB NOT NULL,
  is_system BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. Automation conflicts and resolution
CREATE TABLE IF NOT EXISTS public.automation_conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  automation_a_id UUID REFERENCES public.automations(id) ON DELETE CASCADE,
  automation_b_id UUID REFERENCES public.automations(id) ON DELETE CASCADE,
  conflict_type TEXT NOT NULL, -- 'same_trigger', 'conflicting_actions'
  resolution TEXT NOT NULL CHECK (resolution IN ('priority_wins', 'both_run', 'blocked', 'manual')),
  resolved_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 8. Enable RLS
ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_conflicts ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies - Tenant isolation
CREATE POLICY "Tenant isolation for automations" ON public.automations
FOR ALL USING (tenant_id = public.get_user_tenant_id(auth.uid()) OR is_template = true);

CREATE POLICY "Tenant isolation for triggers" ON public.automation_triggers
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.automations WHERE id = automation_id AND (tenant_id = public.get_user_tenant_id(auth.uid()) OR is_template = true))
);

CREATE POLICY "Tenant isolation for conditions" ON public.automation_conditions
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.automations WHERE id = automation_id AND (tenant_id = public.get_user_tenant_id(auth.uid()) OR is_template = true))
);

CREATE POLICY "Tenant isolation for actions" ON public.automation_actions
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.automations WHERE id = automation_id AND (tenant_id = public.get_user_tenant_id(auth.uid()) OR is_template = true))
);

CREATE POLICY "Tenant isolation for executions" ON public.automation_executions
FOR SELECT USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "System can insert executions" ON public.automation_executions
FOR INSERT WITH CHECK (true);

CREATE POLICY "Public read for templates" ON public.automation_templates
FOR SELECT USING (true);

CREATE POLICY "Admins can manage templates" ON public.automation_templates
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin'))
);

CREATE POLICY "Tenant isolation for conflicts" ON public.automation_conflicts
FOR ALL USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- 10. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_automations_tenant_status ON public.automations(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_automations_module ON public.automations(module);
CREATE INDEX IF NOT EXISTS idx_automation_triggers_event ON public.automation_triggers(trigger_event);
CREATE INDEX IF NOT EXISTS idx_automation_executions_entity ON public.automation_executions(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_automation_executions_created ON public.automation_executions(created_at DESC);

-- 11. Function to check if user can manage automations
CREATE OR REPLACE FUNCTION public.can_manage_automations(p_user_id UUID, p_scope TEXT, p_scope_id UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_branch_id UUID;
BEGIN
  SELECT role::TEXT INTO v_role FROM public.user_roles WHERE user_id = p_user_id;
  
  -- Admin can manage all
  IF v_role IN ('admin', 'super_admin', 'founder') THEN
    RETURN true;
  END IF;
  
  -- Branch Manager can manage branch-scoped
  IF v_role = 'branch_manager' THEN
    SELECT branch_id INTO v_branch_id FROM public.profiles WHERE id = p_user_id;
    IF p_scope = 'branch' AND (p_scope_id IS NULL OR p_scope_id = v_branch_id) THEN
      RETURN true;
    END IF;
  END IF;
  
  -- Sales users cannot create automations
  RETURN false;
END;
$$;

-- 12. Function to reset daily execution counts
CREATE OR REPLACE FUNCTION public.reset_automation_daily_counts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.automations SET executions_today = 0 WHERE executions_today > 0;
END;
$$;

-- 13. Insert pre-built automation templates
INSERT INTO public.automation_templates (name, description, module, category, trigger_config, conditions_config, actions_config) VALUES
-- Sales Discipline Templates
('HOT Lead Response Alert', 'Alert manager when HOT lead not contacted within 2 hours', 'lead', 'sales_discipline',
 '{"trigger_type": "time_based", "trigger_event": "no_activity", "config": {"hours": 2}}'::jsonb,
 '[{"field_path": "lead.lead_classification", "operator": "equals", "value": "hot"}]'::jsonb,
 '[{"action_type": "notify", "category": "communication", "config": {"notify_role": "manager", "message": "HOT lead {lead.business_name} has not been contacted in 2 hours"}}]'::jsonb
),
('Interested Call Follow-up', 'Auto-create follow-up task when call outcome is interested', 'prospect', 'follow_up',
 '{"trigger_type": "event_based", "trigger_event": "call_logged", "config": {}}'::jsonb,
 '[{"field_path": "call.outcome", "operator": "equals", "value": "interested"}]'::jsonb,
 '[{"action_type": "create_task", "category": "sales", "config": {"title": "Follow up: {prospect.business_name}", "priority": "high", "due_days": 1}}]'::jsonb
),
('Idle Deal Alert', 'Alert sales lead when deal has no activity for 7 days', 'deal', 'sales_discipline',
 '{"trigger_type": "time_based", "trigger_event": "no_activity", "config": {"days": 7}}'::jsonb,
 '[{"field_path": "deal.payment_status", "operator": "not_equals", "value": "received"}]'::jsonb,
 '[{"action_type": "notify", "category": "communication", "config": {"notify_role": "sales_lead", "message": "Deal {deal.business_name} has been idle for 7 days"}}]'::jsonb
),
-- Delivery SLA Templates
('Delivery SLA Risk Alert', 'Notify delivery and sales when SLA is at risk', 'delivery', 'sla',
 '{"trigger_type": "time_based", "trigger_event": "sla_breach_risk", "config": {"hours_before": 24}}'::jsonb,
 '[]'::jsonb,
 '[{"action_type": "notify", "category": "communication", "config": {"notify_roles": ["delivery", "sales_executive"], "message": "SLA at risk for {delivery.client_name} - deadline in 24 hours"}}]'::jsonb
),
-- Client Retention Templates
('Renewal Reminder', 'Create task when renewal is due in 60 days', 'client', 'retention',
 '{"trigger_type": "time_based", "trigger_event": "renewal_due", "config": {"days_before": 60}}'::jsonb,
 '[]'::jsonb,
 '[{"action_type": "create_task", "category": "sales", "config": {"title": "Renewal due: {client.business_name}", "priority": "medium", "due_days": 30}}]'::jsonb
),
-- Finance Templates
('Payment Overdue Reminder', 'Send reminder when payment is overdue', 'finance', 'finance',
 '{"trigger_type": "time_based", "trigger_event": "payment_overdue", "config": {"days": 7}}'::jsonb,
 '[]'::jsonb,
 '[{"action_type": "send_email", "category": "communication", "config": {"template": "payment_reminder", "to": "client"}}]'::jsonb
),
-- AI-Based Templates  
('AI HOT Lead Assignment', 'Auto-assign lead when AI marks as HOT', 'lead', 'sales_discipline',
 '{"trigger_type": "ai_based", "trigger_event": "lead_becomes_hot", "config": {}}'::jsonb,
 '[{"field_path": "ai.lead_score", "operator": "greater_than", "value": 80}]'::jsonb,
 '[{"action_type": "assign_lead", "category": "sales", "config": {"assignment_type": "round_robin"}}, {"action_type": "notify", "category": "communication", "config": {"notify_role": "assigned_user", "message": "New HOT lead assigned: {lead.business_name}"}}]'::jsonb
),
-- Performance Templates
('Low Performance PIP Trigger', 'Start PIP workflow when performance drops below threshold', 'incentive', 'sales_discipline',
 '{"trigger_type": "event_based", "trigger_event": "performance_below_threshold", "config": {"weeks": 2}}'::jsonb,
 '[{"field_path": "performance.achievement", "operator": "less_than", "value": 70}]'::jsonb,
 '[{"action_type": "update_field", "category": "system", "config": {"entity": "user", "field": "lifecycle_state", "value": "pip"}}, {"action_type": "notify", "category": "communication", "config": {"notify_role": "admin", "message": "User {user.full_name} placed on PIP due to low performance"}}]'::jsonb
);

-- 14. Enable realtime for execution logs
ALTER PUBLICATION supabase_realtime ADD TABLE public.automation_executions;