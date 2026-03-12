import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // 1. Tasks with deadlines approaching (within 24 hours)
    const { data: upcomingTasks } = await supabase
      .from('tasks')
      .select('id, title, due_date, tenant_id')
      .gt('due_date', now.toISOString())
      .lte('due_date', in24h.toISOString())
      .neq('status', 'completed');

    for (const task of upcomingTasks || []) {
      const { data: assignees } = await supabase
        .from('task_assignments')
        .select('user_id')
        .eq('task_id', task.id);

      for (const a of assignees || []) {
        // Check if reminder already sent
        const { data: existing } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', a.user_id)
          .eq('notification_type', 'task_deadline')
          .eq('related_entity_id', task.id)
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.rpc('create_notification', {
            p_user_id: a.user_id,
            p_type: 'task_deadline',
            p_title: 'Deadline Approaching',
            p_message: `Task "${task.title}" is due within 24 hours`,
            p_module_source: 'delivery',
            p_related_entity_type: 'task',
            p_related_entity_id: task.id,
            p_tenant_id: task.tenant_id,
            p_priority: 'high',
          });
        }
      }
    }

    // 2. Overdue tasks
    const { data: overdueTasks } = await supabase
      .from('tasks')
      .select('id, title, due_date, tenant_id')
      .lt('due_date', now.toISOString())
      .neq('status', 'completed');

    for (const task of overdueTasks || []) {
      const { data: assignees } = await supabase
        .from('task_assignments')
        .select('user_id')
        .eq('task_id', task.id);

      for (const a of assignees || []) {
        const { data: existing } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', a.user_id)
          .eq('notification_type', 'task_overdue')
          .eq('related_entity_id', task.id)
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.rpc('create_notification', {
            p_user_id: a.user_id,
            p_type: 'task_overdue',
            p_title: 'Task Overdue',
            p_message: `Task "${task.title}" is overdue`,
            p_module_source: 'delivery',
            p_related_entity_type: 'task',
            p_related_entity_id: task.id,
            p_tenant_id: task.tenant_id,
            p_priority: 'high',
          });
        }
      }
    }

    // 3. Overdue purchase activities
    const { data: overduePurchase } = await supabase
      .from('purchase_activities')
      .select('id, title, due_date, tenant_id, assigned_to')
      .lt('due_date', now.toISOString())
      .neq('status', 'completed');

    for (const task of overduePurchase || []) {
      if (task.assigned_to) {
        const { data: existing } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', task.assigned_to)
          .eq('notification_type', 'task_overdue')
          .eq('related_entity_id', task.id)
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.rpc('create_notification', {
            p_user_id: task.assigned_to,
            p_type: 'task_overdue',
            p_title: 'Purchase Task Overdue',
            p_message: `Purchase task "${task.title}" is overdue`,
            p_module_source: 'purchase',
            p_related_entity_type: 'purchase_activity',
            p_related_entity_id: task.id,
            p_tenant_id: task.tenant_id,
            p_priority: 'high',
          });
        }
      }
    }

    // 4. SLA deadline reminders
    const { data: slaDeadlines } = await supabase
      .from('delivery_sla')
      .select('id, closure_id, deadline, tenant_id, assigned_to')
      .gt('deadline', now.toISOString())
      .lte('deadline', in24h.toISOString())
      .neq('status', 'completed');

    for (const sla of slaDeadlines || []) {
      if (sla.assigned_to) {
        const { data: existing } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', sla.assigned_to)
          .eq('notification_type', 'sla_warning')
          .eq('related_entity_id', sla.id)
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.rpc('create_notification', {
            p_user_id: sla.assigned_to,
            p_type: 'sla_warning',
            p_title: 'SLA Deadline Approaching',
            p_message: 'An SLA deadline is approaching within 24 hours',
            p_module_source: 'delivery',
            p_related_entity_type: 'delivery_sla',
            p_related_entity_id: sla.id,
            p_tenant_id: sla.tenant_id,
            p_priority: 'high',
          });
        }
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Reminder check error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
