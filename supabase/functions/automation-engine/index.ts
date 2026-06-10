import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AutomationTrigger {
  id: string;
  automation_id: string;
  trigger_type: string;
  trigger_event: string;
  trigger_config: Record<string, any>;
}

interface AutomationCondition {
  id: string;
  automation_id: string;
  condition_group: number;
  field_path: string;
  operator: string;
  value: any;
  logic_operator: string;
}

interface AutomationAction {
  id: string;
  automation_id: string;
  action_order: number;
  action_type: string;
  action_category: string;
  action_config: Record<string, any>;
  delay_minutes: number;
  stop_on_failure: boolean;
}

interface Automation {
  id: string;
  tenant_id: string;
  name: string;
  module: string;
  status: string;
  priority: string;
  daily_limit: number;
  executions_today: number;
  triggers: AutomationTrigger[];
  conditions: AutomationCondition[];
  actions: AutomationAction[];
}

// Evaluate a single condition against entity data
function evaluateCondition(condition: AutomationCondition, entityData: Record<string, any>): boolean {
  const fieldValue = getNestedValue(entityData, condition.field_path);
  const conditionValue = condition.value;

  switch (condition.operator) {
    case 'equals':
      return fieldValue === conditionValue;
    case 'not_equals':
      return fieldValue !== conditionValue;
    case 'greater_than':
      return Number(fieldValue) > Number(conditionValue);
    case 'less_than':
      return Number(fieldValue) < Number(conditionValue);
    case 'contains':
      return String(fieldValue).toLowerCase().includes(String(conditionValue).toLowerCase());
    case 'not_contains':
      return !String(fieldValue).toLowerCase().includes(String(conditionValue).toLowerCase());
    case 'in':
      return Array.isArray(conditionValue) && conditionValue.includes(fieldValue);
    case 'not_in':
      return Array.isArray(conditionValue) && !conditionValue.includes(fieldValue);
    case 'is_empty':
      return !fieldValue || fieldValue === '' || (Array.isArray(fieldValue) && fieldValue.length === 0);
    case 'is_not_empty':
      return fieldValue && fieldValue !== '' && (!Array.isArray(fieldValue) || fieldValue.length > 0);
    case 'between':
      if (Array.isArray(conditionValue) && conditionValue.length === 2) {
        const num = Number(fieldValue);
        return num >= conditionValue[0] && num <= conditionValue[1];
      }
      return false;
    default:
      return false;
  }
}

// Get nested value from object using dot notation
function getNestedValue(obj: Record<string, any>, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// Evaluate all conditions with AND/OR logic
function evaluateConditions(conditions: AutomationCondition[], entityData: Record<string, any>): { passed: boolean; results: Record<string, boolean> } {
  if (!conditions || conditions.length === 0) {
    return { passed: true, results: {} };
  }

  // Group conditions by condition_group
  const groups: Record<number, AutomationCondition[]> = {};
  conditions.forEach(c => {
    if (!groups[c.condition_group]) groups[c.condition_group] = [];
    groups[c.condition_group].push(c);
  });

  const results: Record<string, boolean> = {};
  let overallPassed = true;

  for (const groupId of Object.keys(groups)) {
    const group = groups[Number(groupId)];
    let groupPassed = true;

    for (const condition of group) {
      const conditionResult = evaluateCondition(condition, entityData);
      results[condition.id] = conditionResult;

      if (condition.logic_operator === 'AND') {
        groupPassed = groupPassed && conditionResult;
      } else {
        groupPassed = groupPassed || conditionResult;
      }
    }

    overallPassed = overallPassed && groupPassed;
  }

  return { passed: overallPassed, results };
}

// Execute an action
async function executeAction(
  supabase: any,
  action: AutomationAction,
  entityType: string,
  entityId: string,
  entityData: Record<string, any>,
  automation: Automation
): Promise<{ success: boolean; result?: any; error?: string }> {
  try {
    const config = action.action_config;

    switch (action.action_type) {
      case 'create_task': {
        const { error } = await supabase.from('tasks').insert({
          title: interpolateTemplate(config.title || 'Auto-generated task', entityData),
          description: interpolateTemplate(config.description || '', entityData),
          priority: config.priority || 'medium',
          due_date: config.due_days ? new Date(Date.now() + config.due_days * 86400000).toISOString() : null,
          linked_entity_type: entityType,
          linked_entity_id: entityId,
          is_auto_created: true,
          auto_trigger_type: `automation_${automation.id}`,
          tenant_id: automation.tenant_id,
        });
        if (error) throw error;
        return { success: true };
      }

      case 'notify': {
        const message = interpolateTemplate(config.message || '', entityData);
        // Get users to notify based on role — strictly scoped to the
        // automation's tenant to prevent cross-tenant notifications.
        let userIds: string[] = [];
        const tenantId = automation.tenant_id;

        if (config.notify_role === 'manager' || config.notify_role === 'sales_lead') {
          const q = supabase
            .from('user_roles')
            .select('user_id')
            .in('role', ['admin', 'branch_manager', 'founder']);
          if (tenantId) q.eq('tenant_id', tenantId);
          const { data: managers } = await q;
          userIds = managers?.map((m: any) => m.user_id) || [];
        } else if (config.notify_role === 'assigned_user') {
          userIds = [entityData.assigned_to].filter(Boolean);
        } else if (config.notify_roles) {
          const q = supabase
            .from('user_roles')
            .select('user_id')
            .in('role', config.notify_roles);
          if (tenantId) q.eq('tenant_id', tenantId);
          const { data: users } = await q;
          userIds = users?.map((u: any) => u.user_id) || [];
        }

        // Create notifications
        for (const userId of userIds) {
          await supabase.from('notifications').insert({
            user_id: userId,
            type: 'automation',
            title: `Automation: ${automation.name}`,
            message,
            data: { automation_id: automation.id, entity_type: entityType, entity_id: entityId },
            tenant_id: tenantId,
          });
        }
        return { success: true, result: { notified: userIds.length } };
      }

      case 'assign_lead': {
        if (config.assignment_type === 'round_robin') {
          // Use tenant-scoped helper so round-robin only picks executives
          // from the automation's own tenant.
          const { data: nextUser } = await supabase.rpc(
            'get_next_sales_executive_for_tenant',
            { _tenant_id: automation.tenant_id },
          );
          if (nextUser) {
            const table = entityType === 'lead' ? 'leads' : entityType === 'prospect' ? 'ai_prospects' : 'closures';
            const field = entityType === 'prospect' ? 'assigned_to' : 'assigned_to';
            await supabase.from(table).update({ [field]: nextUser }).eq('id', entityId);
            return { success: true, result: { assigned_to: nextUser } };
          }
        }
        return { success: false, error: 'No user available for assignment' };
      }

      case 'update_field': {
        const { entity, field, value } = config;
        const tableMap: Record<string, string> = {
          lead: 'leads',
          deal: 'closures',
          prospect: 'ai_prospects',
          client: 'clients',
          user: 'profiles',
        };
        const table = tableMap[entity] || entity;
        const { error } = await supabase.from(table).update({ [field]: value }).eq('id', entityId);
        if (error) throw error;
        return { success: true };
      }

      case 'update_deal_stage': {
        const { error } = await supabase
          .from('closures')
          .update({ 
            deal_stage: config.stage,
            updated_at: new Date().toISOString(),
          })
          .eq('id', entityId);
        if (error) throw error;
        return { success: true };
      }

      case 'send_email': {
        // Queue email via edge function
        const { error } = await supabase.functions.invoke('send-email', {
          body: {
            template: config.template,
            to: config.to === 'client' ? entityData.client_email : config.to,
            data: entityData,
          },
        });
        if (error) throw error;
        return { success: true };
      }

      case 'run_ai_research': {
        // Trigger AI research
        const { error } = await supabase.functions.invoke('ai-prospect-enrichment', {
          body: { prospect_id: entityId, research_type: 'deep' },
        });
        if (error) throw error;
        return { success: true };
      }

      case 'update_lead_score': {
        // Recalculate lead score
        await supabase.rpc('calculate_it_prospect_score', { p_prospect_id: entityId });
        return { success: true };
      }

      default:
        return { success: false, error: `Unknown action type: ${action.action_type}` };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Interpolate template strings with entity data
function interpolateTemplate(template: string, data: Record<string, any>): string {
  return template.replace(/\{([^}]+)\}/g, (match, path) => {
    const value = getNestedValue(data, path);
    return value !== undefined ? String(value) : match;
  });
}

// Main automation execution function
async function executeAutomation(
  supabase: any,
  automation: Automation,
  entityType: string,
  entityId: string,
  entityData: Record<string, any>,
  triggerEvent: string
): Promise<{ success: boolean; results: any }> {
  const startTime = Date.now();
  const actionResults: any[] = [];
  let overallSuccess = true;

  // Check daily limit
  if (automation.executions_today >= automation.daily_limit) {
    return { success: false, results: { error: 'Daily execution limit reached' } };
  }

  // Evaluate conditions
  const conditionResults = evaluateConditions(automation.conditions, entityData);
  if (!conditionResults.passed) {
    // Log skipped execution
    await supabase.from('automation_executions').insert({
      tenant_id: automation.tenant_id,
      automation_id: automation.id,
      automation_name: automation.name,
      trigger_event: triggerEvent,
      entity_type: entityType,
      entity_id: entityId,
      conditions_result: conditionResults.results,
      status: 'skipped',
      execution_time_ms: Date.now() - startTime,
    });
    return { success: false, results: { skipped: true, conditions: conditionResults } };
  }

  // Execute actions in order
  const sortedActions = automation.actions.sort((a, b) => a.action_order - b.action_order);
  
  for (const action of sortedActions) {
    // Handle delay
    if (action.delay_minutes > 0) {
      await new Promise(resolve => setTimeout(resolve, action.delay_minutes * 60 * 1000));
    }

    const result = await executeAction(supabase, action, entityType, entityId, entityData, automation);
    actionResults.push({ action_id: action.id, action_type: action.action_type, ...result });

    if (!result.success) {
      overallSuccess = false;
      if (action.stop_on_failure) break;
    }
  }

  // Log execution
  await supabase.from('automation_executions').insert({
    tenant_id: automation.tenant_id,
    automation_id: automation.id,
    automation_name: automation.name,
    trigger_event: triggerEvent,
    entity_type: entityType,
    entity_id: entityId,
    conditions_result: conditionResults.results,
    actions_executed: actionResults,
    status: overallSuccess ? 'success' : actionResults.some(r => r.success) ? 'partial' : 'failed',
    execution_time_ms: Date.now() - startTime,
  });

  // Update execution count
  await supabase
    .from('automations')
    .update({
      executions_today: automation.executions_today + 1,
      last_executed_at: new Date().toISOString(),
    })
    .eq('id', automation.id);

  return { success: overallSuccess, results: { conditions: conditionResults, actions: actionResults } };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { action, trigger_event, entity_type, entity_id, automation_id, tenant_id } = body;

    if (action === 'test') {
      // Test a specific automation
      const { data: automation } = await supabase
        .from('automations')
        .select(`
          *,
          triggers:automation_triggers(*),
          conditions:automation_conditions(*),
          actions:automation_actions(*)
        `)
        .eq('id', automation_id)
        .single();

      if (!automation) {
        return new Response(JSON.stringify({ success: false, error: 'Automation not found' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get entity data
      const entityType = automation.module;
      const tableMap: Record<string, string> = {
        lead: 'leads',
        deal: 'closures',
        prospect: 'ai_prospects',
        client: 'clients',
        delivery: 'delivery_sla',
      };
      const table = tableMap[entityType] || entityType;
      const { data: entityData } = await supabase.from(table).select('*').eq('id', entity_id).single();

      const result = await executeAutomation(
        supabase,
        automation,
        entityType,
        entity_id,
        entityData || {},
        'manual_test'
      );

      return new Response(JSON.stringify({ ...result, tested: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'trigger') {
      // Find matching automations for this trigger event
      const { data: automations } = await supabase
        .from('automations')
        .select(`
          *,
          triggers:automation_triggers(*),
          conditions:automation_conditions(*),
          actions:automation_actions(*)
        `)
        .eq('status', 'active')
        .eq('tenant_id', tenant_id);

      // Filter automations that match the trigger event
      const matchingAutomations = (automations || []).filter((auto: Automation) =>
        auto.triggers.some((t: AutomationTrigger) => t.trigger_event === trigger_event)
      );

      // Sort by priority
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      matchingAutomations.sort((a: Automation, b: Automation) => 
        (priorityOrder[a.priority as keyof typeof priorityOrder] || 1) - (priorityOrder[b.priority as keyof typeof priorityOrder] || 1)
      );

      // Get entity data
      const tableMap: Record<string, string> = {
        lead: 'leads',
        deal: 'closures',
        prospect: 'ai_prospects',
        client: 'clients',
        delivery: 'delivery_sla',
      };
      const table = tableMap[entity_type] || entity_type;
      const { data: entityData } = await supabase.from(table).select('*').eq('id', entity_id).single();

      // Execute each matching automation
      const results = [];
      for (const automation of matchingAutomations) {
        const result = await executeAutomation(
          supabase,
          automation,
          entity_type,
          entity_id,
          entityData || {},
          trigger_event
        );
        results.push({ automation_id: automation.id, automation_name: automation.name, ...result });
      }

      return new Response(JSON.stringify({ success: true, executions: results }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: false, error: 'Unknown action' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Automation engine error:', error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
