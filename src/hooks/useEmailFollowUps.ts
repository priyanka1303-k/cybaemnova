import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface EmailFollowUpTask {
  id: string;
  email_id: string;
  tenant_id: string | null;
  user_id: string;
  entity_type: string;
  entity_id: string;
  entity_name: string | null;
  due_date: string;
  status: string;
  reminder_stage: number;
  is_auto_generated: boolean;
  notes: string | null;
  completed_at: string | null;
  snoozed_until: string | null;
  created_at: string;
  updated_at: string;
}

export const useEmailFollowUps = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: followUpTasks = [], isLoading } = useQuery({
    queryKey: ['email-follow-up-tasks', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('email_follow_up_tasks') as any)
        .select('*')
        .eq('user_id', user!.id)
        .order('due_date', { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data || []) as EmailFollowUpTask[];
    },
  });

  const pendingTasks = followUpTasks.filter(t => t.status === 'pending');
  const overdueTasks = pendingTasks.filter(t => new Date(t.due_date) < new Date());

  const createFollowUpTasks = useMutation({
    mutationFn: async (params: {
      emailId: string;
      entityType: string;
      entityId: string;
      entityName?: string;
      tenantId?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const now = new Date();
      const stages = [
        { stage: 1, hoursLater: 24 },
        { stage: 2, hoursLater: 72 },
        { stage: 3, hoursLater: 168 },
      ];

      const tasks = stages.map(({ stage, hoursLater }) => {
        const dueDate = new Date(now.getTime() + hoursLater * 60 * 60 * 1000);
        return {
          email_id: params.emailId,
          tenant_id: params.tenantId || null,
          user_id: user.id,
          entity_type: params.entityType,
          entity_id: params.entityId,
          entity_name: params.entityName || null,
          due_date: dueDate.toISOString(),
          status: 'pending',
          reminder_stage: stage,
          is_auto_generated: true,
        };
      });

      const { error } = await (supabase
        .from('email_follow_up_tasks') as any)
        .insert(tasks);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-follow-up-tasks'] });
    },
  });

  const completeTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await (supabase
        .from('email_follow_up_tasks') as any)
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-follow-up-tasks'] });
      toast({ title: 'Follow-up completed' });
    },
  });

  const snoozeTask = useMutation({
    mutationFn: async ({ taskId, hours }: { taskId: string; hours: number }) => {
      const snoozedUntil = new Date(Date.now() + hours * 60 * 60 * 1000);
      const { error } = await (supabase
        .from('email_follow_up_tasks') as any)
        .update({
          snoozed_until: snoozedUntil.toISOString(),
          due_date: snoozedUntil.toISOString(),
        })
        .eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-follow-up-tasks'] });
      toast({ title: 'Follow-up snoozed' });
    },
  });

  const dismissAllForEmail = useMutation({
    mutationFn: async (emailId: string) => {
      const { error } = await (supabase
        .from('email_follow_up_tasks') as any)
        .update({ status: 'dismissed' })
        .eq('email_id', emailId)
        .eq('status', 'pending');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-follow-up-tasks'] });
    },
  });

  return {
    followUpTasks,
    pendingTasks,
    overdueTasks,
    isLoading,
    createFollowUpTasks,
    completeTask,
    snoozeTask,
    dismissAllForEmail,
  };
};
