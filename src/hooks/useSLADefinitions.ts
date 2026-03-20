import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';

export interface SLADefinition {
  id: string;
  tenant_id: string;
  service_type: string;
  priority: string;
  response_hours: number;
  resolution_hours: number;
  escalation_after_hours: number | null;
  escalate_to: string | null;
  is_active: boolean;
  created_at: string;
  escalate_to_name?: string;
}

export const useSLADefinitions = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();

  const { data: slaDefinitions = [], isLoading } = useQuery({
    queryKey: ['sla-definitions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_definitions')
        .select('*')
        .order('service_type');
      if (error) throw error;

      const userIds = [...new Set((data || []).filter(s => s.escalate_to).map(s => s.escalate_to!))];
      const { data: users } = userIds.length
        ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
        : { data: [] };

      const userMap = new Map((users || []).map(u => [u.id, u.full_name]));

      return (data || []).map(s => ({
        ...s,
        escalate_to_name: s.escalate_to ? userMap.get(s.escalate_to) : undefined,
      })) as SLADefinition[];
    },
    enabled: !!tenant,
  });

  const createSLA = useMutation({
    mutationFn: async (sla: Partial<SLADefinition>) => {
      const { data, error } = await supabase
        .from('sla_definitions')
        .insert({ ...sla, tenant_id: tenant!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla-definitions'] });
      toast.success('SLA definition created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSLA = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SLADefinition> & { id: string }) => {
      const { error } = await supabase
        .from('sla_definitions')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla-definitions'] });
      toast.success('SLA definition updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSLA = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('sla_definitions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla-definitions'] });
      toast.success('SLA definition deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { slaDefinitions, isLoading, createSLA, updateSLA, deleteSLA };
};
