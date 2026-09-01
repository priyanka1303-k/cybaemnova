import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { notifyByRoles } from '@/lib/moduleNotifications';
import { fireNotificationEmail } from '@/lib/notificationEmail';

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  description?: string;
  assigned_to?: string;
  due_date?: string;
  estimated_hours?: number;
  is_billable?: boolean;
  priority: string;
  status: string;
  sort_order?: number;
  completed_at?: string;
  tenant_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  assignee?: { full_name: string };
}

export interface TaskComment {
  id: string;
  task_id: string;
  subtask_id?: string;
  user_id: string;
  content: string;
  is_edited?: boolean;
  edited_at?: string;
  created_at: string;
  updated_at: string;
  user?: { full_name: string };
}

export interface TaskActivity {
  id: string;
  task_id: string;
  subtask_id?: string;
  user_id: string;
  action_type: string;
  field_name?: string;
  old_value?: string;
  new_value?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  user?: { full_name: string };
}

export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  dependency_type: string;
  created_at: string;
  depends_on?: { title: string; status: string };
}

export const useTaskDetail = (taskId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch task with project & client info
  const { data: task, isLoading: taskLoading } = useQuery({
    queryKey: ['task_detail', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, project:projects(project_name, client_id, client:clients(business_name)), owner:profiles!tasks_owner_id_fkey(full_name)')
        .eq('id', taskId)
        .single();
      if (error) throw error;

      // Fetch assigner name separately since there's no FK constraint for assigned_by
      let assignerName: string | null = null;
      if (data.assigned_by) {
        const { data: assignerData } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', data.assigned_by)
          .single();
        assignerName = assignerData?.full_name || null;
      }

      // Fetch linked entity details (lead, prospect, etc.)
      let linkedEntity: { name: string; type: string } | null = null;
      if (data.linked_entity_type && data.linked_entity_id) {
        try {
          if (data.linked_entity_type === 'lead') {
            const { data: lead } = await supabase
              .from('leads')
              .select('business_name')
              .eq('id', data.linked_entity_id)
              .single();
            if (lead) linkedEntity = { name: lead.business_name || 'Unknown Lead', type: 'lead' };
          } else if (data.linked_entity_type === 'prospect') {
            const { data: prospect } = await supabase
              .from('ai_prospects')
              .select('company_name')
              .eq('id', data.linked_entity_id)
              .single();
            if (prospect) linkedEntity = { name: prospect.company_name || 'Unknown Prospect', type: 'prospect' };
          } else {
            linkedEntity = { name: `${data.linked_entity_type} #${data.linked_entity_id.slice(0, 8)}`, type: data.linked_entity_type };
          }
        } catch {
          // Ignore linked entity fetch errors
        }
      }

      return { ...data, assigner: assignerName ? { full_name: assignerName } : null, linkedEntity } as any;
    },
    enabled: !!taskId,
  });

  // Subtasks
  const { data: subtasks = [], isLoading: subtasksLoading } = useQuery({
    queryKey: ['subtasks', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subtasks')
        .select('*, assignee:profiles!subtasks_assigned_to_profiles_fkey(full_name)')
        .eq('task_id', taskId)
        .order('sort_order', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data as unknown as Subtask[];
    },
    enabled: !!taskId,
  });

  // Comments
  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['task_comments', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_comments')
        .select('*, user:profiles!task_comments_user_id_fkey(full_name)')
        .eq('task_id', taskId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as unknown as TaskComment[];
    },
    enabled: !!taskId,
  });

  // Activity timeline
  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['task_activity', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_activity')
        .select('*, user:profiles!task_activity_user_id_profiles_fkey(full_name)')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as unknown as TaskActivity[];
    },
    enabled: !!taskId,
  });

  // Dependencies
  const { data: dependencies = [] } = useQuery({
    queryKey: ['task_dependencies', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_dependencies')
        .select('*, depends_on:tasks!task_dependencies_depends_on_task_id_fkey(title, status)')
        .eq('task_id', taskId);
      if (error) throw error;
      return data as unknown as TaskDependency[];
    },
    enabled: !!taskId,
  });

  // Time entries for this task
  const { data: timeEntries = [] } = useQuery({
    queryKey: ['task_time_entries', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('*, user:profiles!time_entries_user_id_fkey(full_name)')
        .eq('task_id', taskId)
        .order('start_time', { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!taskId,
  });

  // Mutations
  const createSubtask = useMutation({
    mutationFn: async (subtask: Partial<Subtask>) => {
      const tenantId = task?.tenant_id || (user as any)?.user_metadata?.tenant_id || (user as any)?.tenant_id;
      const { data, error } = await supabase
        .from('subtasks')
        .insert([{
          task_id: taskId,
          title: subtask.title || '',
          description: subtask.description,
          assigned_to: subtask.assigned_to || null,
          due_date: subtask.due_date || null,
          estimated_hours: subtask.estimated_hours || null,
          is_billable: subtask.is_billable ?? true,
          priority: subtask.priority || 'medium',
          status: 'todo',
          created_by: user?.id,
          tenant_id: tenantId || null,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subtasks', taskId] });
      toast({ title: 'Subtask created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create subtask', description: error.message, variant: 'destructive' });
    },
  });

  const updateSubtask = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Subtask> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...updates };
      if (updates.status === 'completed') {
        updateData.completed_at = new Date().toISOString();
      }
      const { data, error } = await supabase
        .from('subtasks')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subtasks', taskId] });
      toast({ title: 'Subtask updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update subtask', description: error.message, variant: 'destructive' });
    },
  });

  const deleteSubtask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('subtasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subtasks', taskId] });
      toast({ title: 'Subtask deleted' });
    },
  });

  const addComment = useMutation({
    mutationFn: async (params: { content: string; subtask_id?: string }) => {
      const { data, error } = await supabase
        .from('task_comments')
        .insert([{
          task_id: taskId,
          user_id: user!.id,
          content: params.content,
          subtask_id: params.subtask_id || null,
        }])
        .select('*, user:profiles!task_comments_user_id_fkey(full_name)')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['task_comments', taskId] });

      // Notify task owner about new comment (if commenter is not the owner)
      if (task && task.owner_id && task.owner_id !== user?.id) {
        supabase.from('profiles').select('email, full_name').eq('id', task.owner_id).single().then(({ data: profile }) => {
          if (profile?.email) {
            fireNotificationEmail({
              event_type: 'task_comment_added',
              user_id: task.owner_id,
              user_email: profile.email,
              user_name: profile.full_name || undefined,
              title: '💬 New Comment on Your Task',
              message: `A new comment was added to task "${task.title}".`,
              module: 'tasks',
              entity_id: taskId,
              entity_type: 'task',
            });
          }
        });
      }

      // Also notify admins
      notifyByRoles({
        roles: ['admin', 'tenant_admin'],
        additionalUserIds: [task?.assigned_by].filter(id => id && id !== user?.id),
        eventType: 'task_comment_added',
        title: '💬 New Task Comment',
        message: `A comment was added to task "${task?.title || 'Unknown'}".`,
        module: 'tasks',
        entityId: taskId,
        entityType: 'task',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add comment', description: error.message, variant: 'destructive' });
    },
  });

  const updateComment = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { error } = await supabase
        .from('task_comments')
        .update({ content, is_edited: true, edited_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_comments', taskId] });
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('task_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_comments', taskId] });
      toast({ title: 'Comment deleted' });
    },
  });

  const addDependency = useMutation({
    mutationFn: async (dependsOnTaskId: string) => {
      const { error } = await supabase
        .from('task_dependencies')
        .insert([{
          task_id: taskId,
          depends_on_task_id: dependsOnTaskId,
          dependency_type: 'blocked_by',
          created_by: user?.id,
        }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_dependencies', taskId] });
      toast({ title: 'Dependency added' });
    },
  });

  const removeDependency = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('task_dependencies').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_dependencies', taskId] });
      toast({ title: 'Dependency removed' });
    },
  });

  // Compute progress from subtasks
  const subtaskProgress = subtasks.length > 0
    ? Math.round((subtasks.filter(s => s.status === 'completed').length / subtasks.length) * 100)
    : 0;

  // Time stats
  const totalLoggedMinutes = timeEntries.reduce((sum: number, e: any) => sum + (e.duration_minutes || 0), 0);
  const billableMinutes = timeEntries.filter((e: any) => e.is_billable).reduce((sum: number, e: any) => sum + (e.duration_minutes || 0), 0);

  const timeStats = {
    totalHours: Math.round(totalLoggedMinutes / 60 * 10) / 10,
    billableHours: Math.round(billableMinutes / 60 * 10) / 10,
    estimatedHours: task?.estimated_hours || 0,
    efficiency: task?.estimated_hours && totalLoggedMinutes > 0
      ? Math.round((task.estimated_hours / (totalLoggedMinutes / 60)) * 100)
      : 0,
  };

  return {
    task,
    taskLoading,
    subtasks,
    subtasksLoading,
    comments,
    commentsLoading,
    activities,
    activitiesLoading,
    dependencies,
    timeEntries,
    timeStats,
    subtaskProgress,
    createSubtask,
    updateSubtask,
    deleteSubtask,
    addComment,
    updateComment,
    deleteComment,
    addDependency,
    removeDependency,
  };
};
