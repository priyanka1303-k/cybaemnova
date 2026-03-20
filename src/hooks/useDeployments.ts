import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';

export interface Deployment {
  id: string;
  tenant_id: string;
  project_id: string | null;
  version: string;
  environment: string;
  status: string;
  deployed_by: string | null;
  deploy_notes: string | null;
  changelog: string | null;
  deployed_at: string | null;
  rollback_at: string | null;
  created_at: string;
  project_name?: string;
  deployer_name?: string;
}

export const useDeployments = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const { data: deployments = [], isLoading } = useQuery({
    queryKey: ['deployments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('deployments')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const projectIds = [...new Set((data || []).filter(d => d.project_id).map(d => d.project_id!))];
      const userIds = [...new Set((data || []).filter(d => d.deployed_by).map(d => d.deployed_by!))];

      const [projects, users] = await Promise.all([
        projectIds.length ? supabase.from('projects').select('id, project_name').in('id', projectIds).then(r => r.data || []) : [],
        userIds.length ? supabase.from('profiles').select('id, full_name').in('id', userIds).then(r => r.data || []) : [],
      ]);

      const projMap = new Map(projects.map(p => [p.id, p.project_name] as [string, string]));
      const userMap = new Map(users.map(u => [u.id, u.full_name] as [string, string]));

      return (data || []).map(d => ({
        ...d,
        project_name: d.project_id ? projMap.get(d.project_id) : undefined,
        deployer_name: d.deployed_by ? userMap.get(d.deployed_by) : undefined,
      })) as Deployment[];
    },
    enabled: !!tenant,
  });

  const createDeployment = useMutation({
    mutationFn: async (dep: Partial<Deployment>) => {
      const { data, error } = await supabase
        .from('deployments')
        .insert({ ...dep, tenant_id: tenant!.id, deployed_by: user?.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deployments'] });
      toast.success('Deployment created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateDeployment = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Deployment> & { id: string }) => {
      const { error } = await supabase
        .from('deployments')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deployments'] });
      toast.success('Deployment updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { deployments, isLoading, createDeployment, updateDeployment };
};
