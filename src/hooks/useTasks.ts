import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fireNotificationEmail } from '@/lib/notificationEmail';
import { notifyByRoles } from '@/lib/moduleNotifications';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'open' | 'in_progress' | 'done' | 'overdue' | 'cancelled';

export interface Task {
  id: string;
  title: string;
  description?: string;
  linked_entity_type?: string;
  linked_entity_id?: string;
  owner_id: string;
  assigned_by?: string;
  due_date?: string;
  priority: TaskPriority;
  status: TaskStatus;
  notes?: string;
  is_auto_created: boolean;
  auto_trigger_type?: string;
  completed_at?: string;
  tenant_id?: string;
  created_at: string;
  updated_at: string;
  project_id?: string;
  estimated_hours?: number;
  is_billable?: boolean;
  parent_task_id?: string;
  progress_percent?: number;
  dependency_task_id?: string;
  dependency_status?: string;
  owner?: { full_name: string };
  assigner?: { full_name: string };
  project?: { project_name: string };
  dependency_task?: { id: string; title: string; status: string };
}

export const useTasks = (filters?: {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  linkedEntityType?: string;
  linkedEntityId?: string;
  projectId?: string;
  ownerId?: string;
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select('*, owner:profiles!tasks_owner_id_fkey(full_name), project:projects!tasks_project_id_fkey(project_name)')
        .is('parent_task_id', null)
        .order('due_date', { ascending: true, nullsFirst: false });

      if (filters?.status?.length) {
        query = query.in('status', filters.status);
      }
      if (filters?.priority?.length) {
        query = query.in('priority', filters.priority);
      }
      if (filters?.linkedEntityType) {
        query = query.eq('linked_entity_type', filters.linkedEntityType);
      }
      if (filters?.linkedEntityId) {
        query = query.eq('linked_entity_id', filters.linkedEntityId);
      }
      if (filters?.projectId) {
        query = query.eq('project_id', filters.projectId);
      }
      if (filters?.ownerId) {
        query = query.eq('owner_id', filters.ownerId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Task[];
    },
    enabled: !!user,
  });

  const createTask = useMutation({
    mutationFn: async (task: Partial<Task>) => {
      const { data, error } = await supabase
        .from('tasks')
        .insert([{
          title: task.title || '',
          description: task.description,
          linked_entity_type: task.linked_entity_type,
          linked_entity_id: task.linked_entity_id,
          due_date: task.due_date,
          priority: task.priority || 'medium',
          status: task.status || 'open',
          notes: task.notes,
          owner_id: task.owner_id || user?.id || '',
          assigned_by: user?.id,
          project_id: task.project_id || null,
          estimated_hours: task.estimated_hours || null,
          is_billable: task.is_billable ?? true,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task created successfully' });

      // Fire task assigned notification to the owner
      if (data?.owner_id && data.owner_id !== user?.id) {
        supabase.from('profiles').select('email, full_name').eq('id', data.owner_id).single().then(({ data: profile }) => {
          if (profile?.email) {
            fireNotificationEmail({
              event_type: 'task_assigned',
              user_id: data.owner_id,
              user_email: profile.email,
              user_name: profile.full_name || undefined,
              title: '📋 New Task Assigned',
              message: `You have been assigned a new task: "${data.title}"${data.due_date ? ` (Due: ${new Date(data.due_date).toLocaleDateString()})` : ''}.`,
              module: 'tasks',
              entity_id: data.id,
              entity_type: 'task',
              details: {
                'Task': data.title || '',
                'Priority': data.priority || 'medium',
                ...(data.due_date ? { 'Due Date': new Date(data.due_date).toLocaleDateString() } : {}),
              },
              priority: data.priority === 'urgent' || data.priority === 'high' ? 'high' : undefined,
            });
          }
        });
      }

      // Notify admin roles about new task
      notifyByRoles({
        roles: ['admin', 'tenant_admin'],
        additionalUserIds: [data?.owner_id].filter((id: string) => id && id !== user?.id),
        eventType: 'task_created',
        title: '📋 New Task Created',
        message: `A new task "${data?.title}" has been created.`,
        module: 'tasks',
        entityId: data?.id,
        entityType: 'task',
      });
    },
  });

  const updateTask = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Task> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...updates };
      if (updates.status === 'done') {
        updateData.completed_at = new Date().toISOString();
      }
      const { data, error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task updated' });

      // Fire notification to task owner if updater is not the owner
      if (data?.owner_id && data.owner_id !== user?.id) {
        supabase.from('profiles').select('email, full_name').eq('id', data.owner_id).single().then(({ data: profile }) => {
          if (profile?.email) {
            fireNotificationEmail({
              event_type: 'task_updated',
              user_id: data.owner_id,
              user_email: profile.email,
              user_name: profile.full_name || undefined,
              title: data.status === 'done' ? '✅ Task Completed' : '📋 Task Updated',
              message: `Task "${data.title}" has been updated. Status: ${data.status}.`,
              module: 'tasks',
              entity_id: data.id,
              entity_type: 'task',
              details: {
                'Task': data.title || '',
                'Status': data.status || '',
                'Priority': data.priority || '',
              },
            });
          }
        });
      }

      // Notify admin and assigner about task updates
      notifyByRoles({
        roles: ['admin', 'tenant_admin'],
        additionalUserIds: [data?.assigned_by].filter((id: string) => id && id !== user?.id),
        eventType: 'task_updated',
        title: data?.status === 'done' ? '✅ Task Completed' : '📋 Task Updated',
        message: `Task "${data?.title}" has been updated. Status: ${data?.status}.`,
        module: 'tasks',
        entityId: data?.id,
        entityType: 'task',
      });
    },
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete task', description: error.message, variant: 'destructive' });
    },
  });

  const taskStats = {
    total: tasks.length,
    open: tasks.filter(t => t.status === 'open').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    overdue: tasks.filter(t => t.status === 'overdue').length,
    done: tasks.filter(t => t.status === 'done').length,
  };

  return {
    tasks,
    isLoading,
    createTask,
    updateTask,
    deleteTask,
    taskStats,
  };
};
