import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type SprintStatus = 'planned' | 'active' | 'completed';

export interface Sprint {
  id: string;
  tenant_id: string;
  project_id: string;
  sprint_name: string;
  start_date: string;
  end_date: string;
  sprint_goal?: string;
  sprint_status: SprintStatus;
  created_at: string;
  updated_at: string;
  project?: { project_name: string };
}

export const useSprints = (projectId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: sprints = [], isLoading } = useQuery({
    queryKey: ['sprints', projectId],
    queryFn: async () => {
      let query = supabase
        .from('sprints')
        .select('*, project:projects(project_name)')
        .order('start_date', { ascending: false });

      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Sprint[];
    },
    enabled: !!user,
  });

  const createSprint = useMutation({
    mutationFn: async (sprint: Partial<Sprint>) => {
      const { data, error } = await supabase
        .from('sprints')
        .insert([{
          project_id: sprint.project_id!,
          sprint_name: sprint.sprint_name!,
          start_date: sprint.start_date!,
          end_date: sprint.end_date!,
          sprint_goal: sprint.sprint_goal || null,
          sprint_status: sprint.sprint_status || 'planned',
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprints'] });
      toast({ title: 'Sprint created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create sprint', description: error.message, variant: 'destructive' });
    },
  });

  const updateSprint = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Sprint> & { id: string }) => {
      const { data, error } = await supabase
        .from('sprints')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprints'] });
      toast({ title: 'Sprint updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update sprint', description: error.message, variant: 'destructive' });
    },
  });

  const activeSprint = sprints.find(s => s.sprint_status === 'active');

  return { sprints, isLoading, createSprint, updateSprint, activeSprint };
};
