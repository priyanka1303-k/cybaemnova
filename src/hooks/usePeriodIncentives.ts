import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IncentiveSlab {
  min: number;
  max: number | null;
  percentage?: number;
  fixed?: number;
  label: string;
}

export interface PeriodIncentiveRule {
  id: string;
  period_type: 'monthly' | 'quarterly' | 'yearly';
  rule_name: string;
  target_type: 'revenue' | 'deals';
  slabs: IncentiveSlab[];
  carry_forward_enabled: boolean;
  carry_forward_percentage: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PeriodIncentiveRecord {
  id: string;
  user_id: string;
  rule_id: string | null;
  period_type: 'monthly' | 'quarterly' | 'yearly';
  period_start: string;
  period_end: string;
  target_value: number | null;
  achieved_value: number;
  slab_achieved: string | null;
  incentive_amount: number;
  carry_forward_amount: number;
  payout_status: 'calculated' | 'approved' | 'paid';
  approved_by: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export const usePeriodIncentives = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch period incentive rules - cached for 5 minutes (rules change rarely)
  const { data: periodRules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['period-incentive-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('period_incentive_rules')
        .select('*')
        .order('period_type');
      if (error) throw error;
      // Parse JSONB slabs
      return data.map(rule => ({
        ...rule,
        slabs: (rule.slabs as unknown as IncentiveSlab[]) || [],
      })) as PeriodIncentiveRule[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - rules don't change often
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });

  // Fetch period incentive records - with pagination limit
  const { data: periodRecords = [], isLoading: recordsLoading } = useQuery({
    queryKey: ['period-incentive-records'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('period_incentive_records')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(100); // OPTIMIZATION: Limit records to last 100
      if (error) throw error;
      return data as PeriodIncentiveRecord[];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - records update on calculation
  });

  // Create period incentive rule
  const createPeriodRule = useMutation({
    mutationFn: async (rule: Omit<PeriodIncentiveRule, 'id' | 'created_at' | 'updated_at'>) => {
      const insertData = {
        period_type: rule.period_type,
        rule_name: rule.rule_name,
        target_type: rule.target_type,
        slabs: JSON.stringify(rule.slabs),
        carry_forward_enabled: rule.carry_forward_enabled,
        carry_forward_percentage: rule.carry_forward_percentage,
        is_active: rule.is_active,
      };
      const { data, error } = await supabase
        .from('period_incentive_rules')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['period-incentive-rules'] });
      toast({ title: 'Period incentive rule created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create rule', description: error.message, variant: 'destructive' });
    },
  });

  // Update period incentive rule
  const updatePeriodRule = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PeriodIncentiveRule> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...updates };
      if (updates.slabs) {
        updateData.slabs = updates.slabs as unknown as object;
      }
      const { data, error } = await supabase
        .from('period_incentive_rules')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['period-incentive-rules'] });
      toast({ title: 'Period incentive rule updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update rule', description: error.message, variant: 'destructive' });
    },
  });

  // Approve period incentive
  const approvePeriodIncentive = useMutation({
    mutationFn: async ({ recordId, approverId }: { recordId: string; approverId: string }) => {
      const { data, error } = await supabase
        .from('period_incentive_records')
        .update({ 
          payout_status: 'approved', 
          approved_by: approverId, 
          approved_at: new Date().toISOString() 
        })
        .eq('id', recordId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['period-incentive-records'] });
      toast({ title: 'Period incentive approved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve incentive', description: error.message, variant: 'destructive' });
    },
  });

  // Mark period incentive as paid
  const markPeriodIncentivePaid = useMutation({
    mutationFn: async (recordId: string) => {
      const { data, error } = await supabase
        .from('period_incentive_records')
        .update({ 
          payout_status: 'paid', 
          paid_at: new Date().toISOString() 
        })
        .eq('id', recordId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['period-incentive-records'] });
      toast({ title: 'Period incentive marked as paid' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to mark as paid', description: error.message, variant: 'destructive' });
    },
  });

  // Get user's period records by type
  const getUserPeriodRecords = (userId: string, periodType?: 'monthly' | 'quarterly' | 'yearly') => {
    return periodRecords.filter(r => 
      r.user_id === userId && 
      (!periodType || r.period_type === periodType)
    );
  };

  // Get period summary
  const getPeriodSummary = (periodType: 'monthly' | 'quarterly' | 'yearly') => {
    const records = periodRecords.filter(r => r.period_type === periodType);
    return {
      total: records.length,
      totalAmount: records.reduce((sum, r) => sum + r.incentive_amount, 0),
      pending: records.filter(r => r.payout_status === 'calculated').length,
      approved: records.filter(r => r.payout_status === 'approved').length,
      paid: records.filter(r => r.payout_status === 'paid').length,
    };
  };

  // Calculate incentive based on slabs
  const calculateSlabIncentive = (achieved: number, slabs: IncentiveSlab[]): { amount: number; slab: string } => {
    const sortedSlabs = [...slabs].sort((a, b) => a.min - b.min);
    
    for (const slab of sortedSlabs.reverse()) {
      if (achieved >= slab.min && (slab.max === null || achieved <= slab.max)) {
        const amount = slab.percentage 
          ? (achieved * slab.percentage / 100) 
          : (slab.fixed || 0);
        return { amount, slab: slab.label };
      }
    }
    
    return { amount: 0, slab: 'Below threshold' };
  };

  return {
    periodRules,
    periodRecords,
    isLoading: rulesLoading || recordsLoading,
    createPeriodRule,
    updatePeriodRule,
    approvePeriodIncentive,
    markPeriodIncentivePaid,
    getUserPeriodRecords,
    getPeriodSummary,
    calculateSlabIncentive,
  };
};
