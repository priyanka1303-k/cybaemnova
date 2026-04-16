import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CommissionRule {
  id: string;
  rule_name: string;
  service_id: string | null;
  commission_type: 'percentage' | 'flat';
  commission_value: number;
  fast_closure_bonus: number;
  fast_closure_hours: number;
  high_value_bonus: number;
  high_value_threshold: number;
  sla_compliant_bonus: number;
  is_active: boolean;
}

export interface CommissionRecord {
  id: string;
  closure_id: string;
  sales_executive_id: string;
  base_commission: number;
  fast_closure_bonus: number;
  high_value_bonus: number;
  sla_bonus: number;
  total_commission: number;
  month: string;
  is_approved: boolean;
  approved_by: string | null;
  approved_at: string | null;
}

export const useCommissions = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: commissionRules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['commission-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commission_rules')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as CommissionRule[];
    },
  });

  const { data: commissionRecords = [], isLoading: recordsLoading } = useQuery({
    queryKey: ['commission-records'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commission_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as CommissionRecord[];
    },
  });

  const createRule = useMutation({
    mutationFn: async (ruleData: { rule_name: string; commission_type?: string; commission_value?: number; service_id?: string }) => {
      const { data, error } = await supabase
        .from('commission_rules')
        .insert([ruleData])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commission-rules'] });
      toast({ title: 'Commission rule created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create rule', description: error.message, variant: 'destructive' });
    },
  });

  const updateRule = useMutation({
    mutationFn: async ({ id, ...ruleData }: Partial<CommissionRule> & { id: string }) => {
      const { data, error } = await supabase
        .from('commission_rules')
        .update(ruleData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commission-rules'] });
      toast({ title: 'Commission rule updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update rule', description: error.message, variant: 'destructive' });
    },
  });

  const approveCommissions = useMutation({
    mutationFn: async ({ recordIds, userId }: { recordIds: string[]; userId: string }) => {
      const { error } = await supabase
        .from('commission_records')
        .update({ 
          is_approved: true, 
          approved_by: userId, 
          approved_at: new Date().toISOString() 
        })
        .in('id', recordIds);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commission-records'] });
      toast({ title: 'Commissions approved' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve', description: error.message, variant: 'destructive' });
    },
  });

  // Calculate commission summary per user
  const getCommissionSummary = (userId: string, month?: string) => {
    const userRecords = commissionRecords.filter(r => 
      r.sales_executive_id === userId && 
      (!month || r.month === month)
    );
    
    return {
      totalCommission: userRecords.reduce((sum, r) => sum + Number(r.total_commission), 0),
      approvedCommission: userRecords.filter(r => r.is_approved).reduce((sum, r) => sum + Number(r.total_commission), 0),
      pendingCommission: userRecords.filter(r => !r.is_approved).reduce((sum, r) => sum + Number(r.total_commission), 0),
      dealsCount: userRecords.length,
    };
  };

  return {
    commissionRules,
    commissionRecords,
    isLoading: rulesLoading || recordsLoading,
    createRule,
    updateRule,
    approveCommissions,
    getCommissionSummary,
  };
};
