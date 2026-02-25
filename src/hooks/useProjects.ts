import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type ProjectStatus = 'draft' | 'active' | 'on_hold' | 'at_risk' | 'delayed' | 'completed' | 'cancelled';
export type ProjectBillableType = 'fixed' | 'time_and_material';

export interface Project {
  id: string;
  project_name: string;
  client_id: string;
  deal_id?: string;
  start_date?: string;
  end_date?: string;
  project_manager_id: string;
  status: ProjectStatus;
  budget?: number;
  estimated_hours?: number;
  billable_type: ProjectBillableType;
  currency: string;
  description?: string;
  tenant_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  client?: { business_name: string };
  manager?: { full_name: string };
}

export const useProjects = (filters?: { status?: ProjectStatus[] }) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', filters],
    queryFn: async () => {
      let query = supabase
        .from('projects')
        .select('*, client:clients(business_name), manager:profiles!projects_project_manager_id_fkey(full_name)')
        .order('created_at', { ascending: false });

      if (filters?.status?.length) {
        query = query.in('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Project[];
    },
    enabled: !!user,
  });

  const createProject = useMutation({
    mutationFn: async (project: Partial<Project>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('projects')
        .insert([{
          project_name: project.project_name || '',
          client_id: project.client_id,
          deal_id: project.deal_id || null,
          start_date: project.start_date || null,
          end_date: project.end_date || null,
          project_manager_id: project.project_manager_id || userData.user.id,
          status: project.status || 'active',
          budget: project.budget || null,
          estimated_hours: project.estimated_hours || null,
          billable_type: project.billable_type || 'fixed',
          currency: project.currency || 'INR',
          description: project.description || null,
          created_by: userData.user.id,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Project created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create project', description: error.message, variant: 'destructive' });
    },
  });

  const updateProject = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Project> & { id: string }) => {
      const { data, error } = await supabase
        .from('projects')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Project updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update project', description: error.message, variant: 'destructive' });
    },
  });

  const deleteProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('projects').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Project deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete project', description: error.message, variant: 'destructive' });
    },
  });

  const projectStats = {
    total: projects.length,
    active: projects.filter(p => p.status === 'active').length,
    onHold: projects.filter(p => p.status === 'on_hold').length,
    completed: projects.filter(p => p.status === 'completed').length,
  };

  return { projects, isLoading, createProject, updateProject, deleteProject, projectStats };
};
