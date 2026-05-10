import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';

export interface MaintenanceWindow {
  id: string;
  tenant_id: string;
  title: string;
  description: string | null;
  window_type: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  actual_start: string | null;
  actual_end: string | null;
  ci_ids: string[];
  asset_ids: string[];
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
}

export const useMaintenanceWindows = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['maintenance-windows', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('maintenance_windows' as any)
        .select('*')
        .order('scheduled_start', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as MaintenanceWindow[];
    },
  });
};

export const useSaveMaintenanceWindow = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<MaintenanceWindow> & { id?: string }) => {
      const body: any = { ...payload, tenant_id: tenantId };
      if (payload.id) {
        const { error } = await supabase.from('maintenance_windows' as any).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('maintenance_windows' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-windows'] });
      toast.success('Maintenance window saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};
