import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface Epic {
  id: string;
  tenant_id: string;
  project_id: string;
  epic_name: string;
  description?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export const useEpics = (projectId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: epics = [], isLoading } = useQuery({
    queryKey: ['epics', projectId],
    queryFn: async () => {
      let query = supabase
        .from('epics')
        .select('*')
        .order('created_at', { ascending: false });

      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Epic[];
    },
    enabled: !!user,
  });

  const createEpic = useMutation({
    mutationFn: async (epic: Partial<Epic>) => {
      const { data, error } = await supabase
        .from('epics')
        .insert([{
          project_id: epic.project_id!,
          epic_name: epic.epic_name!,
          description: epic.description || null,
          status: epic.status || 'open',
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['epics'] });
      toast({ title: 'Epic created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create epic', description: error.message, variant: 'destructive' });
    },
  });

  const updateEpic = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Epic> & { id: string }) => {
      const { data, error } = await supabase
        .from('epics')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['epics'] });
      toast({ title: 'Epic updated' });
    },
  });

  return { epics, isLoading, createEpic, updateEpic };
};
