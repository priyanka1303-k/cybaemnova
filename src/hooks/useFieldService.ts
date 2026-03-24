import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';

export interface FieldServiceVisit {
  id: string;
  tenant_id: string;
  work_order_id: string | null;
  client_id: string | null;
  assigned_user_id: string | null;
  asset_id: string | null;
  visit_date: string;
  scheduled_time: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_lat: number | null;
  check_in_lng: number | null;
  check_out_lat: number | null;
  check_out_lng: number | null;
  distance_km: number | null;
  location: string | null;
  status: string;
  report_notes: string | null;
  customer_signature: boolean;
  created_at: string;
  client_name?: string;
  engineer_name?: string;
}

export const useFieldService = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['field-service-visits'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('*')
        .order('visit_date', { ascending: false });
      if (error) throw error;

      const clientIds = [...new Set((data || []).filter(v => v.client_id).map(v => v.client_id!))];
      const userIds = [...new Set((data || []).filter(v => v.assigned_user_id).map(v => v.assigned_user_id!))];

      const [clients, users] = await Promise.all([
        clientIds.length ? supabase.from('clients').select('id, business_name').in('id', clientIds).then(r => r.data || []) : [],
        userIds.length ? supabase.from('profiles').select('id, full_name').in('id', userIds).then(r => r.data || []) : [],
      ]);

      const clientMap = new Map(clients.map(c => [c.id, c.business_name] as [string, string]));
      const userMap = new Map(users.map(u => [u.id, u.full_name] as [string, string]));

      return (data || []).map(v => ({
        ...v,
        client_name: v.client_id ? clientMap.get(v.client_id) : undefined,
        engineer_name: v.assigned_user_id ? userMap.get(v.assigned_user_id) : undefined,
      })) as unknown as FieldServiceVisit[];
    },
    enabled: !!tenant,
  });

  const createVisit = useMutation({
    mutationFn: async (visit: Partial<FieldServiceVisit>) => {
      const { data, error } = await supabase
        .from('field_service_visits')
        .insert({ ...visit, tenant_id: tenant!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success('Visit scheduled');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateVisit = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FieldServiceVisit> & { id: string }) => {
      const { error } = await supabase
        .from('field_service_visits')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success('Visit updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { visits, isLoading, createVisit, updateVisit };
};
