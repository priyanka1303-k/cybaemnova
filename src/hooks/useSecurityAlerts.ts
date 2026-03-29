import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';

export interface SecurityAlert {
  id: string;
  tenant_id: string;
  alert_type: string;
  severity: string;
  title: string;
  description: string | null;
  source_ip: string | null;
  user_id: string | null;
  module_key: string | null;
  metadata: Record<string, any>;
  status: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export const useSecurityAlerts = (statusFilter?: string) => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['security-alerts', tenantId, statusFilter],
    queryFn: async () => {
      if (!tenantId) return [];
      let query = supabase
        .from('security_alerts')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(a => ({ ...a, metadata: (a.metadata as Record<string, any>) || {} })) as SecurityAlert[];
    },
    enabled: !!tenantId,
  });

  // Realtime subscription for new alerts
  useEffect(() => {
    if (!tenantId) return;
    const channel = supabase
      .channel('security-alerts-realtime')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'security_alerts',
        filter: `tenant_id=eq.${tenantId}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['security-alerts', tenantId] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [tenantId, queryClient]);

  const newAlertCount = alerts.filter(a => a.status === 'new').length;

  const acknowledgeAlert = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('security_alerts')
        .update({ status: 'acknowledged', acknowledged_by: user?.id, acknowledged_at: new Date().toISOString() } as any)
        .eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['security-alerts'] }),
  });

  const resolveAlert = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('security_alerts')
        .update({ status: 'resolved', resolved_by: user?.id, resolved_at: new Date().toISOString() } as any)
        .eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['security-alerts'] }),
  });

  return { alerts, isLoading, newAlertCount, acknowledgeAlert, resolveAlert };
};
