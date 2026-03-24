import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';

export interface WorkOrder {
  id: string;
  tenant_id: string;
  order_number: number;
  title: string;
  description: string | null;
  work_type: string;
  client_id: string | null;
  assigned_team_id: string | null;
  assigned_user_id: string | null;
  priority: string;
  status: string;
  sla_hours: number | null;
  sla_deadline: string | null;
  started_at: string | null;
  completed_at: string | null;
  linked_project_id: string | null;
  linked_asset_id: string | null;
  linked_amc_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  client_name?: string;
  team_name?: string;
  assigned_user_name?: string;
  project_name?: string;
  task_count?: number;
}

export const useWorkOrders = (projectId?: string) => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const { data: workOrders = [], isLoading } = useQuery({
    queryKey: ['work-orders', projectId],
    queryFn: async () => {
      let query = supabase
        .from('work_orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (projectId) {
        query = query.eq('linked_project_id', projectId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const clientIds = [...new Set((data || []).filter(w => w.client_id).map(w => w.client_id!))];
      const teamIds = [...new Set((data || []).filter(w => w.assigned_team_id).map(w => w.assigned_team_id!))];
      const userIds = [...new Set((data || []).filter(w => w.assigned_user_id).map(w => w.assigned_user_id!))];
      const projectIds = [...new Set((data || []).filter(w => w.linked_project_id).map(w => w.linked_project_id!))];
      const woIds = (data || []).map(w => w.id);

      const [clients, teams, users, projects, taskCounts] = await Promise.all([
        clientIds.length ? supabase.from('clients').select('id, business_name').in('id', clientIds).then(r => r.data || []) : [],
        teamIds.length ? supabase.from('delivery_teams').select('id, team_name').in('id', teamIds).then(r => r.data || []) : [],
        userIds.length ? supabase.from('profiles').select('id, full_name').in('id', userIds).then(r => r.data || []) : [],
        projectIds.length ? supabase.from('projects').select('id, project_name').in('id', projectIds).then(r => r.data || []) : [],
        woIds.length ? supabase.from('tasks').select('work_order_id').in('work_order_id', woIds).then(r => {
          const counts = new Map<string, number>();
          (r.data || []).forEach((t: any) => {
            if (t.work_order_id) counts.set(t.work_order_id, (counts.get(t.work_order_id) || 0) + 1);
          });
          return counts;
        }) : new Map<string, number>(),
      ]);

      const clientMap = new Map(clients.map(c => [c.id, c.business_name] as [string, string]));
      const teamMap = new Map(teams.map(t => [t.id, t.team_name] as [string, string]));
      const userMap = new Map(users.map(u => [u.id, u.full_name] as [string, string]));
      const projectMap = new Map(projects.map(p => [p.id, p.project_name] as [string, string]));

      return (data || []).map(w => ({
        ...w,
        client_name: w.client_id ? clientMap.get(w.client_id) : undefined,
        team_name: w.assigned_team_id ? teamMap.get(w.assigned_team_id) : undefined,
        assigned_user_name: w.assigned_user_id ? userMap.get(w.assigned_user_id) : undefined,
        project_name: w.linked_project_id ? projectMap.get(w.linked_project_id) : undefined,
        task_count: taskCounts.get(w.id) || 0,
      })) as WorkOrder[];
    },
    enabled: !!tenant,
  });

  const createWorkOrder = useMutation({
    mutationFn: async (wo: Partial<WorkOrder>) => {
      const { data, error } = await supabase
        .from('work_orders')
        .insert({
          ...wo,
          tenant_id: tenant!.id,
          created_by: user?.id,
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      toast.success('Work order created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateWorkOrder = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WorkOrder> & { id: string }) => {
      const { error } = await supabase
        .from('work_orders')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      toast.success('Work order updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { workOrders, isLoading, createWorkOrder, updateWorkOrder };
};
