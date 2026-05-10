import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useEffect } from 'react';

export interface ItAlert {
  id: string;
  tenant_id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  title: string;
  description: string | null;
  source_type: string | null;
  asset_id: string | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export const useMonitoringAlerts = () => {
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['it-alerts', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('it_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data || []) as unknown as ItAlert[];
    },
  });

  useEffect(() => {
    if (!tenantId) return;
    const ch = supabase
      .channel('it-alerts-' + tenantId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'it_alerts' }, () => {
        qc.invalidateQueries({ queryKey: ['it-alerts'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [tenantId, qc]);

  return query;
};

export const useAcknowledgeAlert = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('it_alerts')
        .update({ status: 'acknowledged', acknowledged_by: user?.id, acknowledged_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['it-alerts'] }); toast.success('Alert acknowledged'); },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useResolveAlert = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('it_alerts')
        .update({ status: 'resolved', resolved_by: user?.id, resolved_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['it-alerts'] }); toast.success('Alert resolved'); },
    onError: (e: Error) => toast.error(e.message),
  });
};
