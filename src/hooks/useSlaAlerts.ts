import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SlaAlert {
  id: string;
  delivery_sla_id: string;
  alert_type: 'time_warning' | 'breach_risk' | 'overload';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  is_acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export const useSlaAlerts = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['sla-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_alerts')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as SlaAlert[];
    },
  });

  const acknowledgeAlert = useMutation({
    mutationFn: async ({ alertId, userId }: { alertId: string; userId: string }) => {
      const { error } = await supabase
        .from('sla_alerts')
        .update({
          is_acknowledged: true,
          acknowledged_by: userId,
          acknowledged_at: new Date().toISOString(),
        })
        .eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla-alerts'] });
      toast({ title: 'Alert acknowledged' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to acknowledge', description: error.message, variant: 'destructive' });
    },
  });

  const checkAlerts = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('check-sla-alerts');
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sla-alerts'] });
      if (data.alertsCreated > 0) {
        toast({ title: `${data.alertsCreated} new SLA alerts detected`, variant: 'destructive' });
      }
    },
    onError: (error: Error) => {
      console.error('Failed to check alerts:', error);
    },
  });

  const activeAlerts = alerts.filter(a => !a.is_acknowledged);
  const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical');
  const highAlerts = activeAlerts.filter(a => a.severity === 'high');

  return {
    alerts,
    activeAlerts,
    criticalAlerts,
    highAlerts,
    isLoading,
    acknowledgeAlert: acknowledgeAlert.mutate,
    checkAlerts: checkAlerts.mutate,
  };
};
