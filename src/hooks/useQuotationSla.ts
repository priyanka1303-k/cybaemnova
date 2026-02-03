import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// =====================================================
// QUOTATION SLA CONFIG
// =====================================================

export interface QuotationSlaConfig {
  id: string;
  tenant_id: string | null;
  stage_from: string;
  stage_to: string;
  sla_hours: number;
  warning_hours: number;
  is_active: boolean;
}

export const useQuotationSlaConfig = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: slaConfigs = [], isLoading } = useQuery({
    queryKey: ['quotation-sla-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_sla_config')
        .select('*')
        .order('stage_from');
      if (error) throw error;
      return data as QuotationSlaConfig[];
    },
  });

  const updateSlaConfig = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<QuotationSlaConfig>) => {
      const { data, error } = await supabase
        .from('quotation_sla_config')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotation-sla-config'] });
      toast({ title: 'SLA config updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update SLA config', description: error.message, variant: 'destructive' });
    },
  });

  const getSlaForTransition = (from: string, to: string) => {
    return slaConfigs.find(c => c.stage_from === from && c.stage_to === to && c.is_active);
  };

  return { slaConfigs, isLoading, updateSlaConfig, getSlaForTransition };
};

// =====================================================
// QUOTATION SLA STATUS (individual quotation tracking)
// =====================================================

export type SlaStatus = 'on_track' | 'at_risk' | 'breached';

export interface QuotationSlaStatus {
  quotation_id: string;
  sla_status: SlaStatus;
  current_stage_entered_at: string;
  sla_deadline: string | null;
  time_remaining_hours: number | null;
  time_remaining_minutes: number | null;
  is_overdue: boolean;
}

export const calculateSlaStatus = (
  currentStageEnteredAt: string | null,
  slaDeadline: string | null
): { status: SlaStatus; timeRemaining: { hours: number; minutes: number } | null; isOverdue: boolean } => {
  if (!slaDeadline) {
    return { status: 'on_track', timeRemaining: null, isOverdue: false };
  }

  const now = new Date();
  const deadline = new Date(slaDeadline);
  const diff = deadline.getTime() - now.getTime();
  
  const isOverdue = diff < 0;
  const absDiff = Math.abs(diff);
  const hours = Math.floor(absDiff / (1000 * 60 * 60));
  const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

  let status: SlaStatus = 'on_track';
  if (isOverdue) {
    status = 'breached';
  } else if (diff < 2 * 60 * 60 * 1000) { // Less than 2 hours
    status = 'at_risk';
  }

  return {
    status,
    timeRemaining: { hours, minutes },
    isOverdue,
  };
};

export const getSlaStatusColor = (status: SlaStatus): string => {
  switch (status) {
    case 'on_track':
      return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
    case 'at_risk':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
    case 'breached':
      return 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

export const getSlaStatusLabel = (status: SlaStatus): string => {
  switch (status) {
    case 'on_track':
      return 'On Track';
    case 'at_risk':
      return 'At Risk';
    case 'breached':
      return 'Breached';
    default:
      return status;
  }
};
