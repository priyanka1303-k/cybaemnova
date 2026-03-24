import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export interface WorkOrderTask {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  owner_id: string;
  work_order_id: string;
  project_id?: string;
  due_date?: string;
  estimated_hours?: number;
  owner_name?: string;
  created_at: string;
}

export const useWorkOrderTasks = (workOrderId?: string) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['work-order-tasks', workOrderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, owner:profiles!tasks_owner_id_fkey(full_name)')
        .eq('work_order_id', workOrderId as string)
        .is('parent_task_id', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((t: any) => ({
        ...t,
        owner_name: t.owner?.full_name || 'Unknown',
      })) as WorkOrderTask[];
    },
    enabled: !!workOrderId,
  });

  const createTask = useMutation({
    mutationFn: async (task: { title: string; description?: string; priority?: string; owner_id?: string; due_date?: string; estimated_hours?: number; project_id?: string }) => {
      const { data, error } = await supabase
        .from('tasks')
        .insert([{
          title: task.title,
          description: task.description,
          priority: task.priority || 'medium',
          status: 'open',
          owner_id: task.owner_id || user?.id || '',
          assigned_by: user?.id,
          work_order_id: workOrderId,
          project_id: task.project_id || null,
          due_date: task.due_date || null,
          estimated_hours: task.estimated_hours || null,
        }] as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-order-tasks', workOrderId] });
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      toast.success('Task created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { tasks, isLoading, createTask };
};
