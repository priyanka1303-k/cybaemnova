import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';

export interface ServiceRequest {
  id: string;
  tenant_id: string;
  request_number: number;
  title: string;
  description: string | null;
  request_source: string;
  client_id: string | null;
  requested_by: string | null;
  assigned_team_id: string | null;
  assigned_user_id: string | null;
  priority: string;
  status: string;
  work_order_id: string | null;
  created_at: string;
  client_name?: string;
  team_name?: string;
}

export const useServiceRequests = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['service-requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const clientIds = [...new Set((data || []).filter(r => r.client_id).map(r => r.client_id!))];
      const teamIds = [...new Set((data || []).filter(r => r.assigned_team_id).map(r => r.assigned_team_id!))];

      const [clients, teams] = await Promise.all([
        clientIds.length ? supabase.from('clients').select('id, business_name').in('id', clientIds).then(r => r.data || []) : [],
        teamIds.length ? supabase.from('delivery_teams').select('id, team_name').in('id', teamIds).then(r => r.data || []) : [],
      ]);

      const clientMap = new Map(clients.map(c => [c.id, c.business_name] as [string, string]));
      const teamMap = new Map(teams.map(t => [t.id, t.team_name] as [string, string]));

      return (data || []).map(r => ({
        ...r,
        client_name: r.client_id ? clientMap.get(r.client_id) : undefined,
        team_name: r.assigned_team_id ? teamMap.get(r.assigned_team_id) : undefined,
      })) as ServiceRequest[];
    },
    enabled: !!tenant,
  });

  const createRequest = useMutation({
    mutationFn: async (req: Partial<ServiceRequest>) => {
      const { data, error } = await supabase
        .from('service_requests')
        .insert({ ...req, tenant_id: tenant!.id, requested_by: user?.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-requests'] });
      toast.success('Service request created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateRequest = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ServiceRequest> & { id: string }) => {
      const { error } = await supabase
        .from('service_requests')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-requests'] });
      toast.success('Request updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { requests, isLoading, createRequest, updateRequest };
};
