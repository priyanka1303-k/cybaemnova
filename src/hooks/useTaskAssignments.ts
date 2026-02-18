import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface TaskAssignment {
  id: string;
  task_id: string;
  user_id: string;
  assigned_by: string | null;
  assigned_at: string;
  tenant_id: string | null;
  user?: { full_name: string };
}

export const useTaskAssignments = (taskId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ['task_assignments', taskId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_assignments')
        .select('*, user:profiles!task_assignments_user_id_profiles_fkey(full_name)')
        .eq('task_id', taskId!);
      if (error) throw error;
      return (data as any[]).map((a) => ({
        ...a,
        full_name: a.user?.full_name,
      })) as (TaskAssignment & { full_name?: string })[];
    },
    enabled: !!taskId,
  });

  const assignUser = useMutation({
    mutationFn: async (userId: string) => {
      // Get tenant_id from current user's profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const { error } = await supabase
        .from('task_assignments')
        .insert([{
          task_id: taskId!,
          user_id: userId,
          assigned_by: user!.id,
          tenant_id: profile?.tenant_id,
        }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_assignments', taskId] });
      toast({ title: 'User assigned' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign user', description: error.message, variant: 'destructive' });
    },
  });

  const removeAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase
        .from('task_assignments')
        .delete()
        .eq('id', assignmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task_assignments', taskId] });
      toast({ title: 'User removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove assignment', description: error.message, variant: 'destructive' });
    },
  });

  return {
    assignments,
    isLoading,
    assignUser,
    removeAssignment,
  };
};
