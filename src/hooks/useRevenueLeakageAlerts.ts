import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
export type AlertType = 
  | 'quotation_not_shared' 
  | 'invoice_not_generated' 
  | 'payment_overdue' 
  | 'quotation_expired'
  | 'discount_unapproved'
  | 'pricing_violation';

export interface RevenueLeakageAlert {
  id: string;
  tenant_id: string | null;
  alert_type: AlertType;
  severity: AlertSeverity;
  entity_type: string;
  entity_id: string;
  entity_reference: string | null;
  message: string;
  details: Record<string, any> | null;
  estimated_value: number | null;
  currency: string;
  is_acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  owner_user_id: string | null;
  created_at: string;
  owner?: { id: string; full_name: string; email: string } | null;
}

export const useRevenueLeakageAlerts = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['revenue-leakage-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('revenue_leakage_alerts')
        .select(`
          *,
          owner:profiles!revenue_leakage_alerts_owner_user_id_fkey(id, full_name, email)
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as RevenueLeakageAlert[];
    },
  });

  const acknowledgeAlert = useMutation({
    mutationFn: async (alertId: string) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('revenue_leakage_alerts')
        .update({
          is_acknowledged: true,
          acknowledged_by: userData.user.id,
          acknowledged_at: new Date().toISOString(),
        })
        .eq('id', alertId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenue-leakage-alerts'] });
      toast({ title: 'Alert acknowledged' });
    },
  });

  const resolveAlert = useMutation({
    mutationFn: async ({ alertId, notes }: { alertId: string; notes?: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('revenue_leakage_alerts')
        .update({
          is_resolved: true,
          resolved_by: userData.user.id,
          resolved_at: new Date().toISOString(),
          resolution_notes: notes || null,
        })
        .eq('id', alertId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenue-leakage-alerts'] });
      toast({ title: 'Alert resolved' });
    },
  });

  const checkLeakage = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('check_revenue_leakage');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenue-leakage-alerts'] });
    },
  });

  // Computed values
  const unresolvedAlerts = alerts.filter(a => !a.is_resolved);
  const criticalAlerts = unresolvedAlerts.filter(a => a.severity === 'critical');
  const highAlerts = unresolvedAlerts.filter(a => a.severity === 'high');
  
  const totalEstimatedLeakage = unresolvedAlerts.reduce(
    (sum, alert) => sum + (alert.estimated_value || 0), 
    0
  );

  return {
    alerts,
    unresolvedAlerts,
    criticalAlerts,
    highAlerts,
    totalEstimatedLeakage,
    isLoading,
    acknowledgeAlert,
    resolveAlert,
    checkLeakage,
  };
};

export const getAlertSeverityColor = (severity: AlertSeverity): string => {
  switch (severity) {
    case 'critical':
      return 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900 dark:text-red-300 dark:border-red-700';
    case 'high':
      return 'bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-900 dark:text-orange-300 dark:border-orange-700';
    case 'medium':
      return 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-700';
    case 'low':
      return 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

export const getAlertTypeLabel = (type: AlertType): string => {
  switch (type) {
    case 'quotation_not_shared':
      return 'Quotation Not Shared';
    case 'invoice_not_generated':
      return 'Invoice Not Generated';
    case 'payment_overdue':
      return 'Payment Overdue';
    case 'quotation_expired':
      return 'Quotation Expired';
    case 'discount_unapproved':
      return 'Unapproved Discount';
    case 'pricing_violation':
      return 'Pricing Violation';
    default:
      return type;
  }
};
