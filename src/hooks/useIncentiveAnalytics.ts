import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IncentiveAnalyticsSnapshot {
  id: string;
  user_id: string | null;
  snapshot_date: string;
  total_incentive_earned: number;
  deals_closed: number;
  deals_cancelled: number;
  deals_refunded: number;
  revenue_generated: number;
  churn_rate: number;
  performance_score: number;
  retention_score: number;
  created_at: string;
}

export interface AIIncentiveSuggestion {
  id: string;
  suggestion_type: string;
  target_entity_type: string | null;
  target_entity_id: string | null;
  current_config: Record<string, unknown> | null;
  suggested_config: Record<string, unknown> | null;
  reasoning: string | null;
  confidence_score: number | null;
  input_signals: Record<string, unknown> | null;
  status: 'pending' | 'applied' | 'rejected' | 'expired';
  applied_by: string | null;
  applied_at: string | null;
  rejection_reason: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncentiveAuditLog {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  actor_id: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export const useIncentiveAnalytics = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch analytics snapshots - with pagination and caching
  const { data: snapshots = [], isLoading: snapshotsLoading } = useQuery({
    queryKey: ['incentive-analytics-snapshots'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incentive_analytics_snapshots')
        .select('*')
        .order('snapshot_date', { ascending: false })
        .limit(100); // OPTIMIZATION: Limit to last 100 snapshots
      if (error) throw error;
      return data as IncentiveAnalyticsSnapshot[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch AI suggestions - only pending ones for performance
  const { data: aiSuggestions = [], isLoading: suggestionsLoading } = useQuery({
    queryKey: ['ai-incentive-suggestions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_incentive_suggestions')
        .select('*')
        .in('status', ['pending', 'applied']) // OPTIMIZATION: Skip old rejected/expired
        .order('created_at', { ascending: false })
        .limit(50); // OPTIMIZATION: Limit suggestions
      if (error) throw error;
      return data.map(s => ({
        ...s,
        current_config: (s.current_config as Record<string, unknown>) || null,
        suggested_config: (s.suggested_config as Record<string, unknown>) || null,
        input_signals: (s.input_signals as Record<string, unknown>) || null,
      })) as AIIncentiveSuggestion[];
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
  });

  // Fetch audit logs - with pagination (already limited to 100)
  const { data: auditLogs = [], isLoading: auditLoading } = useQuery({
    queryKey: ['incentive-audit-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incentive_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data.map(l => ({
        ...l,
        old_values: (l.old_values as Record<string, unknown>) || null,
        new_values: (l.new_values as Record<string, unknown>) || null,
        metadata: (l.metadata as Record<string, unknown>) || null,
      })) as IncentiveAuditLog[];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Apply AI suggestion
  const applySuggestion = useMutation({
    mutationFn: async ({ suggestionId, applierId }: { suggestionId: string; applierId: string }) => {
      const { data, error } = await supabase
        .from('ai_incentive_suggestions')
        .update({ 
          status: 'applied', 
          applied_by: applierId, 
          applied_at: new Date().toISOString() 
        })
        .eq('id', suggestionId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-incentive-suggestions'] });
      toast({ title: 'AI suggestion applied successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to apply suggestion', description: error.message, variant: 'destructive' });
    },
  });

  // Reject AI suggestion
  const rejectSuggestion = useMutation({
    mutationFn: async ({ suggestionId, reason }: { suggestionId: string; reason: string }) => {
      const { data, error } = await supabase
        .from('ai_incentive_suggestions')
        .update({ 
          status: 'rejected', 
          rejection_reason: reason 
        })
        .eq('id', suggestionId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-incentive-suggestions'] });
      toast({ title: 'AI suggestion rejected' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to reject suggestion', description: error.message, variant: 'destructive' });
    },
  });

  // Log incentive action
  const logAction = useMutation({
    mutationFn: async (log: Omit<IncentiveAuditLog, 'id' | 'created_at'>) => {
      const insertData = {
        action_type: log.action_type,
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        actor_id: log.actor_id,
        old_values: log.old_values ? JSON.stringify(log.old_values) : null,
        new_values: log.new_values ? JSON.stringify(log.new_values) : null,
        reason: log.reason,
        metadata: log.metadata ? JSON.stringify(log.metadata) : null,
      };
      const { data, error } = await supabase
        .from('incentive_audit_logs')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-audit-logs'] });
    },
    onError: (error: Error) => {
      console.error('Failed to log action:', error);
    },
  });

  // Calculate incentive vs churn correlation
  const getChurnCorrelation = (userId?: string) => {
    const userSnapshots = userId 
      ? snapshots.filter(s => s.user_id === userId)
      : snapshots;
    
    if (userSnapshots.length === 0) return null;

    const avgIncentive = userSnapshots.reduce((sum, s) => sum + s.total_incentive_earned, 0) / userSnapshots.length;
    const avgChurn = userSnapshots.reduce((sum, s) => sum + s.churn_rate, 0) / userSnapshots.length;
    
    // Calculate correlation coefficient
    const n = userSnapshots.length;
    const sumX = userSnapshots.reduce((sum, s) => sum + s.total_incentive_earned, 0);
    const sumY = userSnapshots.reduce((sum, s) => sum + s.churn_rate, 0);
    const sumXY = userSnapshots.reduce((sum, s) => sum + (s.total_incentive_earned * s.churn_rate), 0);
    const sumX2 = userSnapshots.reduce((sum, s) => sum + (s.total_incentive_earned ** 2), 0);
    const sumY2 = userSnapshots.reduce((sum, s) => sum + (s.churn_rate ** 2), 0);
    
    const numerator = (n * sumXY) - (sumX * sumY);
    const denominator = Math.sqrt(((n * sumX2) - (sumX ** 2)) * ((n * sumY2) - (sumY ** 2)));
    
    const correlation = denominator !== 0 ? numerator / denominator : 0;

    return {
      avgIncentive,
      avgChurn,
      correlation,
      dataPoints: userSnapshots.length,
      alerts: {
        highIncentiveHighChurn: userSnapshots.filter(s => 
          s.total_incentive_earned > avgIncentive && s.churn_rate > avgChurn
        ).length,
        lowIncentiveHighChurn: userSnapshots.filter(s => 
          s.total_incentive_earned < avgIncentive && s.churn_rate > avgChurn
        ).length,
      },
    };
  };

  // Get pending AI suggestions
  const getPendingSuggestions = () => {
    return aiSuggestions.filter(s => s.status === 'pending');
  };

  // Get low confidence suggestions (for warnings)
  const getLowConfidenceSuggestions = () => {
    return aiSuggestions.filter(s => 
      s.status === 'pending' && 
      s.confidence_score !== null && 
      s.confidence_score < 60
    );
  };

  return {
    snapshots,
    aiSuggestions,
    auditLogs,
    isLoading: snapshotsLoading || suggestionsLoading || auditLoading,
    applySuggestion,
    rejectSuggestion,
    logAction,
    getChurnCorrelation,
    getPendingSuggestions,
    getLowConfidenceSuggestions,
  };
};
