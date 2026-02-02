import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

// Types
export interface Automation {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  module: 'prospect' | 'lead' | 'deal' | 'delivery' | 'client' | 'incentive' | 'finance' | 'support';
  status: 'active' | 'paused' | 'draft' | 'archived';
  scope: 'user' | 'team' | 'branch' | 'tenant';
  scope_id: string | null;
  priority: 'high' | 'medium' | 'low';
  daily_limit: number;
  executions_today: number;
  last_executed_at: string | null;
  is_template: boolean;
  template_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  triggers?: AutomationTrigger[];
  conditions?: AutomationCondition[];
  actions?: AutomationAction[];
}

export interface AutomationTrigger {
  id: string;
  automation_id: string;
  trigger_type: 'time_based' | 'event_based' | 'ai_based';
  trigger_event: string;
  trigger_config: Record<string, any>;
}

export interface AutomationCondition {
  id: string;
  automation_id: string;
  condition_group: number;
  field_path: string;
  operator: string;
  value: any;
  logic_operator: 'AND' | 'OR';
}

export interface AutomationAction {
  id: string;
  automation_id: string;
  action_order: number;
  action_type: string;
  action_category: 'sales' | 'communication' | 'delivery' | 'finance' | 'ai' | 'system';
  action_config: Record<string, any>;
  delay_minutes: number;
  stop_on_failure: boolean;
}

export interface AutomationExecution {
  id: string;
  automation_id: string;
  automation_name: string;
  trigger_event: string;
  entity_type: string;
  entity_id: string;
  conditions_result: Record<string, any> | null;
  actions_executed: Record<string, any> | null;
  status: 'success' | 'partial' | 'failed' | 'skipped';
  error_message: string | null;
  execution_time_ms: number | null;
  affected_user_id: string | null;
  created_at: string;
}

export interface AutomationTemplate {
  id: string;
  name: string;
  description: string | null;
  module: string;
  category: string;
  trigger_config: Record<string, any>;
  conditions_config: any[];
  actions_config: any[];
  is_system: boolean;
  usage_count: number;
}

// Trigger event options
export const TRIGGER_EVENTS = {
  time_based: [
    { value: 'no_activity', label: 'No activity for X time' },
    { value: 'sla_breach_risk', label: 'SLA nearing breach' },
    { value: 'renewal_due', label: 'Renewal due in X days' },
    { value: 'payment_overdue', label: 'Payment overdue' },
  ],
  event_based: [
    { value: 'lead_created', label: 'Lead created' },
    { value: 'deal_stage_changed', label: 'Deal stage changed' },
    { value: 'deal_closed_won', label: 'Deal closed won' },
    { value: 'deal_closed_lost', label: 'Deal closed lost' },
    { value: 'payment_received', label: 'Payment received' },
    { value: 'delivery_assigned', label: 'Delivery assigned' },
    { value: 'delivery_delayed', label: 'Delivery delayed' },
    { value: 'call_logged', label: 'Call logged' },
    { value: 'task_completed', label: 'Task completed' },
    { value: 'form_abandoned', label: 'Form abandoned' },
    { value: 'website_visit', label: 'Website visit threshold crossed' },
    { value: 'job_change_detected', label: 'Job change detected' },
    { value: 'performance_below_threshold', label: 'Performance below threshold' },
  ],
  ai_based: [
    { value: 'lead_becomes_hot', label: 'Lead becomes HOT' },
    { value: 'churn_risk_detected', label: 'Churn risk detected' },
    { value: 'deal_risk_detected', label: 'Deal risk detected' },
    { value: 'client_health_drops', label: 'Client health drops' },
    { value: 'high_intent_signal', label: 'High intent signal detected' },
  ],
};

// Action type options
export const ACTION_TYPES = {
  sales: [
    { value: 'assign_lead', label: 'Assign/Reassign lead' },
    { value: 'create_task', label: 'Create task' },
    { value: 'update_deal_stage', label: 'Update deal stage' },
    { value: 'start_sequence', label: 'Start outreach sequence' },
  ],
  communication: [
    { value: 'send_email', label: 'Send email' },
    { value: 'send_whatsapp', label: 'Send WhatsApp' },
    { value: 'post_chat_message', label: 'Post chat message' },
    { value: 'notify', label: 'Send notification' },
  ],
  delivery: [
    { value: 'assign_delivery', label: 'Assign delivery team' },
    { value: 'update_sla_status', label: 'Update SLA status' },
    { value: 'escalate_issue', label: 'Escalate issue' },
  ],
  finance: [
    { value: 'trigger_invoice', label: 'Trigger invoice' },
    { value: 'send_payment_reminder', label: 'Send payment reminder' },
  ],
  ai: [
    { value: 'run_ai_research', label: 'Run AI research' },
    { value: 'generate_pitch', label: 'Generate sales pitch' },
    { value: 'update_lead_score', label: 'Update lead score' },
  ],
  system: [
    { value: 'update_field', label: 'Update field value' },
    { value: 'log_audit', label: 'Log to audit' },
  ],
};

// Condition operators
export const CONDITION_OPERATORS = [
  { value: 'equals', label: 'Equals' },
  { value: 'not_equals', label: 'Does not equal' },
  { value: 'greater_than', label: 'Greater than' },
  { value: 'less_than', label: 'Less than' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Does not contain' },
  { value: 'in', label: 'Is one of' },
  { value: 'not_in', label: 'Is not one of' },
  { value: 'is_empty', label: 'Is empty' },
  { value: 'is_not_empty', label: 'Is not empty' },
  { value: 'between', label: 'Between' },
];

// Main hook
export const useAutomationEngine = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch all automations
  const { data: automations = [], isLoading: isLoadingAutomations } = useQuery({
    queryKey: ['automations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('automations')
        .select(`
          *,
          triggers:automation_triggers(*),
          conditions:automation_conditions(*),
          actions:automation_actions(*)
        `)
        .eq('is_template', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Automation[];
    },
  });

  // Fetch templates
  const { data: templates = [], isLoading: isLoadingTemplates } = useQuery({
    queryKey: ['automation_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('automation_templates')
        .select('*')
        .order('category', { ascending: true });

      if (error) throw error;
      return data as AutomationTemplate[];
    },
  });

  // Fetch execution logs
  const { data: executions = [], isLoading: isLoadingExecutions } = useQuery({
    queryKey: ['automation_executions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('automation_executions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data as AutomationExecution[];
    },
  });

  // Create automation
  const createAutomation = useMutation({
    mutationFn: async (automationData: {
      name: string;
      description?: string;
      module: Automation['module'];
      scope?: Automation['scope'];
      priority?: Automation['priority'];
      daily_limit?: number;
      triggers: Omit<AutomationTrigger, 'id' | 'automation_id'>[];
      conditions?: Omit<AutomationCondition, 'id' | 'automation_id'>[];
      actions: Omit<AutomationAction, 'id' | 'automation_id'>[];
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Create main automation record
      const { data: automation, error: automationError } = await supabase
        .from('automations')
        .insert({
          name: automationData.name,
          description: automationData.description,
          module: automationData.module,
          scope: automationData.scope || 'tenant',
          priority: automationData.priority || 'medium',
          daily_limit: automationData.daily_limit || 100,
          status: 'draft',
          created_by: user.id,
        })
        .select()
        .single();

      if (automationError) throw automationError;

      // Create triggers
      if (automationData.triggers.length > 0) {
        const { error: triggersError } = await supabase
          .from('automation_triggers')
          .insert(automationData.triggers.map(t => ({
            ...t,
            automation_id: automation.id,
          })));
        if (triggersError) throw triggersError;
      }

      // Create conditions
      if (automationData.conditions && automationData.conditions.length > 0) {
        const { error: conditionsError } = await supabase
          .from('automation_conditions')
          .insert(automationData.conditions.map(c => ({
            ...c,
            automation_id: automation.id,
          })));
        if (conditionsError) throw conditionsError;
      }

      // Create actions
      if (automationData.actions.length > 0) {
        const { error: actionsError } = await supabase
          .from('automation_actions')
          .insert(automationData.actions.map((a, idx) => ({
            ...a,
            automation_id: automation.id,
            action_order: idx + 1,
          })));
        if (actionsError) throw actionsError;
      }

      return automation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
      toast({ title: 'Automation created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create automation', description: error.message, variant: 'destructive' });
    },
  });

  // Create from template
  const createFromTemplate = useMutation({
    mutationFn: async (templateId: string) => {
      if (!user) throw new Error('Not authenticated');

      const template = templates.find(t => t.id === templateId);
      if (!template) throw new Error('Template not found');

      // Create automation from template
      const { data: automation, error: automationError } = await supabase
        .from('automations')
        .insert({
          name: template.name,
          description: template.description,
          module: template.module,
          status: 'draft',
          template_id: templateId,
          created_by: user.id,
        })
        .select()
        .single();

      if (automationError) throw automationError;

      // Create trigger from template config
      const triggerConfig = template.trigger_config;
      await supabase
        .from('automation_triggers')
        .insert({
          automation_id: automation.id,
          trigger_type: triggerConfig.trigger_type,
          trigger_event: triggerConfig.trigger_event,
          trigger_config: triggerConfig.config || {},
        });

      // Create conditions from template
      if (template.conditions_config.length > 0) {
        await supabase
          .from('automation_conditions')
          .insert(template.conditions_config.map((c: any, idx: number) => ({
            automation_id: automation.id,
            condition_group: 1,
            field_path: c.field_path,
            operator: c.operator,
            value: c.value,
            logic_operator: 'AND',
          })));
      }

      // Create actions from template
      await supabase
        .from('automation_actions')
        .insert(template.actions_config.map((a: any, idx: number) => ({
          automation_id: automation.id,
          action_order: idx + 1,
          action_type: a.action_type,
          action_category: a.category,
          action_config: a.config || {},
        })));

      // Increment template usage
      await supabase
        .from('automation_templates')
        .update({ usage_count: (template.usage_count || 0) + 1 })
        .eq('id', templateId);

      return automation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
      queryClient.invalidateQueries({ queryKey: ['automation_templates'] });
      toast({ title: 'Automation created from template' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create from template', description: error.message, variant: 'destructive' });
    },
  });

  // Update automation status
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Automation['status'] }) => {
      const { error } = await supabase
        .from('automations')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
      toast({ title: 'Automation status updated' });
    },
  });

  // Delete automation
  const deleteAutomation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('automations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
      toast({ title: 'Automation deleted' });
    },
  });

  // Execute automation manually (for testing)
  const testAutomation = useMutation({
    mutationFn: async ({ automationId, testEntityId }: { automationId: string; testEntityId: string }) => {
      const { data, error } = await supabase.functions.invoke('automation-engine', {
        body: {
          action: 'test',
          automation_id: automationId,
          entity_id: testEntityId,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['automation_executions'] });
      toast({ 
        title: 'Test completed', 
        description: data?.success ? 'Automation executed successfully' : 'Automation conditions not met',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Test failed', description: error.message, variant: 'destructive' });
    },
  });

  return {
    automations,
    templates,
    executions,
    isLoading: isLoadingAutomations || isLoadingTemplates,
    isLoadingExecutions,
    createAutomation,
    createFromTemplate,
    updateStatus,
    deleteAutomation,
    testAutomation,
  };
};
