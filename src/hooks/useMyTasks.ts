import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface UnifiedTask {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  started_at: string | null;
  module: 'sales' | 'delivery' | 'hr' | 'purchase';
  source_table: string;
  linked_entity_id: string | null;
  linked_entity_type: string | null;
  linked_entity_label: string | null;
  sla_hours: number | null;
  sla_breached: boolean;
  time_spent_minutes: number;
  is_timer_running: boolean;
  timer_started_at: string | null;
}

const normalizeStatus = (status: string): string => {
  const map: Record<string, string> = {
    'todo': 'pending',
    'not_started': 'pending',
    'open': 'pending',
    'pending': 'pending',
    'in_progress': 'in_progress',
    'in-progress': 'in_progress',
    'active': 'in_progress',
    'completed': 'completed',
    'done': 'completed',
    'closed': 'completed',
    'cancelled': 'completed',
    'overdue': 'overdue',
  };
  return map[status?.toLowerCase()] || status?.toLowerCase() || 'pending';
};

export const useMyTasks = () => {
  const { user, role, roles: authRoles } = useAuth();

  const isManager = (() => {
    const allRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return allRoles.some(r => ['admin', 'tenant_admin', 'founder', 'sales_manager', 'delivery_manager', 'branch_manager', 'purchase_manager'].includes(r));
  })();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['my_tasks', user?.id, isManager],
    queryFn: async () => {
      if (!user?.id) return [];

      const allTasks: UnifiedTask[] = [];

      // 1. Sales/Delivery tasks (tasks table) - owner or assigned
      const [tasksOwned, taskAssignments] = await Promise.all([
        supabase
          .from('tasks')
          .select('*')
          .eq('owner_id', user.id)
          .is('deleted_at', null),
        supabase
          .from('task_assignments')
          .select('task_id')
          .eq('user_id', user.id),
      ]);

      const assignedTaskIds = (taskAssignments.data || []).map((a: any) => a.task_id);
      
      let assignedTasks: any[] = [];
      if (assignedTaskIds.length > 0) {
        const { data } = await supabase
          .from('tasks')
          .select('*')
          .in('id', assignedTaskIds)
          .is('deleted_at', null);
        assignedTasks = data || [];
      }

      const allSalesTasks = [...(tasksOwned.data || []), ...assignedTasks];
      const seenIds = new Set<string>();
      
      for (const t of allSalesTasks) {
        if (seenIds.has(t.id)) continue;
        seenIds.add(t.id);
        const module = t.project_id ? 'delivery' : 'sales';
        allTasks.push({
          id: t.id,
          title: t.title,
          description: t.description,
          status: normalizeStatus(t.status || 'pending'),
          priority: t.priority || 'medium',
          due_date: t.due_date,
          created_at: t.created_at,
          updated_at: t.updated_at,
          completed_at: t.completed_at,
          started_at: null,
          module,
          source_table: 'tasks',
          linked_entity_id: t.linked_entity_id || t.project_id,
          linked_entity_type: t.linked_entity_type || (t.project_id ? 'project' : null),
          linked_entity_label: null,
          sla_hours: null,
          sla_breached: false,
          time_spent_minutes: 0,
          is_timer_running: false,
          timer_started_at: null,
        });
      }

      // 2. HR activities
      const { data: hrTasks } = await supabase
        .from('hr_activities')
        .select('*, job_opening:hr_job_openings(title)')
        .or(`assigned_to.eq.${user.id},created_by.eq.${user.id}`);

      for (const t of (hrTasks || [])) {
        allTasks.push({
          id: t.id,
          title: t.title,
          description: t.description,
          status: normalizeStatus(t.status),
          priority: t.priority || 'medium',
          due_date: t.due_date,
          created_at: t.created_at,
          updated_at: t.updated_at,
          completed_at: t.completed_at,
          started_at: t.started_at,
          module: 'hr',
          source_table: 'hr_activities',
          linked_entity_id: t.job_opening_id,
          linked_entity_type: 'job_opening',
          linked_entity_label: (t as any).job_opening?.title || null,
          sla_hours: t.sla_hours,
          sla_breached: t.sla_breached || false,
          time_spent_minutes: t.time_spent_minutes || 0,
          is_timer_running: t.is_timer_running || false,
          timer_started_at: t.timer_started_at,
        });
      }

      // 3. Purchase activities (direct assigned_to/created_by + junction table)
      const [directPurchase, purchaseAssignments] = await Promise.all([
        supabase
          .from('purchase_activities')
          .select('*, purchase_request:purchase_requests!purchase_activities_purchase_request_id_fkey(item_name)')
          .or(`assigned_to.eq.${user.id},created_by.eq.${user.id}`),
        supabase
          .from('purchase_task_assignments')
          .select('purchase_activity_id')
          .eq('user_id', user.id),
      ]);

      const assignedPurchaseIds = (purchaseAssignments.data || []).map((a: any) => a.purchase_activity_id);
      let junctionPurchaseTasks: any[] = [];
      if (assignedPurchaseIds.length > 0) {
        const { data } = await supabase
          .from('purchase_activities')
          .select('*, purchase_request:purchase_requests!purchase_activities_purchase_request_id_fkey(item_name)')
          .in('id', assignedPurchaseIds);
        junctionPurchaseTasks = data || [];
      }

      const allPurchaseTasks = [...(directPurchase.data || []), ...junctionPurchaseTasks];
      const seenPurchaseIds = new Set<string>();

      for (const t of allPurchaseTasks) {
        if (seenPurchaseIds.has(t.id)) continue;
        seenPurchaseIds.add(t.id);
        allTasks.push({
          id: t.id,
          title: t.title,
          description: t.description,
          status: normalizeStatus(t.status),
          priority: t.priority || 'medium',
          due_date: t.due_date,
          created_at: t.created_at,
          updated_at: t.updated_at,
          completed_at: t.completed_at,
          started_at: t.started_at,
          module: 'purchase',
          source_table: 'purchase_activities',
          linked_entity_id: t.purchase_request_id,
          linked_entity_type: 'purchase_request',
          linked_entity_label: (t as any).purchase_request?.item_name || null,
          sla_hours: t.sla_hours,
          sla_breached: t.sla_breached || false,
          time_spent_minutes: t.time_spent_minutes || 0,
          is_timer_running: t.is_timer_running || false,
          timer_started_at: t.timer_started_at,
        });
      }

      // Sort by due_date ascending (null last), then by created_at desc
      allTasks.sort((a, b) => {
        if (a.due_date && b.due_date) return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
        if (a.due_date) return -1;
        if (b.due_date) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      // Mark overdue
      const now = new Date();
      for (const t of allTasks) {
        if (t.due_date && new Date(t.due_date) < now && t.status !== 'completed') {
          t.status = 'overdue';
        }
      }

      return allTasks;
    },
    enabled: !!user?.id,
  });

  const summary = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    overdue: tasks.filter(t => t.status === 'overdue').length,
    completed: tasks.filter(t => t.status === 'completed').length,
  };

  return { tasks, isLoading, summary };
};
