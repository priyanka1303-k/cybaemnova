import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Json } from '@/integrations/supabase/types';

export interface IncentiveGlobalConfig {
  id: string;
  tenant_id: string;
  config_key: string;
  config_value: Record<string, unknown>;
  description: string | null;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
}

export interface IncentivePlan {
  id: string;
  tenant_id: string;
  plan_name: string;
  description: string | null;
  incentive_type: 'percentage' | 'slab' | 'fixed' | 'hybrid';
  incentive_basis: 'deal_value' | 'collected_payment' | 'mrr' | 'renewals';
  frequency: 'monthly' | 'quarterly' | 'yearly';
  min_target_percentage: number;
  min_deal_value: number;
  base_value: number;
  percentage_value: number;
  slabs: IncentiveSlab[];
  eligibility_rules: Record<string, unknown>;
  is_default: boolean;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncentiveSlab {
  min: number;
  max: number | null;
  percentage?: number;
  fixed?: number;
  label: string;
}

export interface BranchIncentiveRule {
  id: string;
  tenant_id: string;
  branch_id: string;
  base_plan_id: string | null;
  override_slabs: IncentiveSlab[] | null;
  override_targets: Record<string, number> | null;
  max_incentive_cap: number | null;
  team_incentive_enabled: boolean;
  team_incentive_pool_percentage: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserIncentiveAssignment {
  id: string;
  tenant_id: string;
  user_id: string;
  plan_id: string | null;
  custom_target: number | null;
  custom_percentage_override: number | null;
  effective_from: string;
  effective_until: string | null;
  is_active: boolean;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncentiveCalculation {
  id: string;
  tenant_id: string;
  user_id: string;
  branch_id: string | null;
  plan_id: string | null;
  period_type: 'monthly' | 'quarterly' | 'yearly';
  period_start: string;
  period_end: string;
  target_value: number;
  achieved_value: number;
  achievement_percentage: number;
  base_incentive: number;
  bonus_incentive: number;
  team_share: number;
  deductions: number;
  total_incentive: number;
  calculation_details: Record<string, unknown>;
  status: 'pending' | 'calculated' | 'branch_approved' | 'admin_approved' | 'rejected' | 'paid';
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  paid_at: string | null;
  payment_reference: string | null;
  created_at: string;
  updated_at: string;
}

export interface DealBonusRule {
  id: string;
  tenant_id: string;
  rule_name: string;
  description: string | null;
  bonus_type: 'fixed' | 'percentage' | 'multiplier';
  bonus_value: number;
  criteria: Record<string, unknown>;
  valid_from: string;
  valid_until: string | null;
  max_uses: number | null;
  current_uses: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncentiveSummaryCache {
  id: string;
  entity_type: 'user' | 'branch' | 'team';
  entity_id: string;
  period_type: string;
  period_key: string;
  total_target: number;
  total_achieved: number;
  total_incentive: number;
  pending_approval_count: number;
  deals_count: number;
  last_calculated_at: string;
}

export const useAdvancedIncentives = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';
  const isBranchManager = role === 'branch_manager';

  // Fetch global config
  const { data: globalConfig = [], isLoading: configLoading } = useQuery({
    queryKey: ['incentive-global-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incentive_global_config')
        .select('*')
        .order('config_key');
      if (error) throw error;
      return data.map(c => ({
        ...c,
        config_value: c.config_value as Record<string, unknown>
      })) as IncentiveGlobalConfig[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch incentive plans
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['incentive-plans'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('enterprise_incentive_plans')
        .select('*')
        .order('plan_name');
      if (error) throw error;
      return data.map(p => ({
        ...p,
        slabs: (p.slabs as unknown as IncentiveSlab[]) || [],
        eligibility_rules: (p.eligibility_rules as Record<string, unknown>) || {}
      })) as IncentivePlan[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch branch rules
  const { data: branchRules = [], isLoading: branchRulesLoading } = useQuery({
    queryKey: ['branch-incentive-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('branch_incentive_rules')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data.map(r => ({
        ...r,
        override_slabs: (r.override_slabs as unknown as IncentiveSlab[]) || null,
        override_targets: (r.override_targets as Record<string, number>) || null
      })) as BranchIncentiveRule[];
    },
    staleTime: 3 * 60 * 1000,
  });

  // Fetch user assignments
  const { data: userAssignments = [], isLoading: assignmentsLoading } = useQuery({
    queryKey: ['user-incentive-assignments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_incentive_assignments')
        .select('*')
        .eq('is_active', true)
        .order('effective_from', { ascending: false });
      if (error) throw error;
      return data as UserIncentiveAssignment[];
    },
    staleTime: 3 * 60 * 1000,
  });

  // Fetch calculations with role-based filtering
  const { data: calculations = [], isLoading: calculationsLoading } = useQuery({
    queryKey: ['incentive-calculations', user?.id, isAdmin, isBranchManager],
    queryFn: async () => {
      let query = supabase
        .from('incentive_calculations')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(100);

      // Sales users only see their own
      if (!isAdmin && !isBranchManager && user?.id) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data.map(c => ({
        ...c,
        calculation_details: (c.calculation_details as Record<string, unknown>) || {}
      })) as IncentiveCalculation[];
    },
    staleTime: 2 * 60 * 1000,
  });

  // Fetch deal bonus rules
  const { data: dealBonusRules = [], isLoading: bonusRulesLoading } = useQuery({
    queryKey: ['deal-bonus-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('deal_bonus_rules')
        .select('*')
        .order('valid_from', { ascending: false });
      if (error) throw error;
      return data.map(r => ({
        ...r,
        criteria: (r.criteria as Record<string, unknown>) || {}
      })) as DealBonusRule[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch summary cache for current user
  const { data: userSummary = null, isLoading: summaryLoading } = useQuery({
    queryKey: ['incentive-summary', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { data, error } = await supabase
        .from('incentive_summary_cache')
        .select('*')
        .eq('entity_type', 'user')
        .eq('entity_id', user.id)
        .eq('period_key', currentMonth)
        .maybeSingle();
      if (error) throw error;
      return data as IncentiveSummaryCache | null;
    },
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });

  // Update global config
  const updateGlobalConfig = useMutation({
    mutationFn: async ({ configKey, configValue }: { configKey: string; configValue: Record<string, unknown> }) => {
      const { data, error } = await supabase
        .from('incentive_global_config')
        .update({ config_value: configValue as Json, updated_at: new Date().toISOString() })
        .eq('config_key', configKey)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-global-config'] });
      toast({ title: 'Configuration updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update config', description: error.message, variant: 'destructive' });
    },
  });

  // Create incentive plan
  const createPlan = useMutation({
    mutationFn: async (plan: Partial<IncentivePlan>) => {
      const insertData = {
        plan_name: plan.plan_name || '',
        description: plan.description || null,
        incentive_type: plan.incentive_type || 'percentage',
        incentive_basis: plan.incentive_basis || 'deal_value',
        frequency: plan.frequency || 'monthly',
        min_target_percentage: plan.min_target_percentage || 0,
        min_deal_value: plan.min_deal_value || 0,
        base_value: plan.base_value || 0,
        percentage_value: plan.percentage_value || 0,
        slabs: (plan.slabs || []) as unknown as Json,
        eligibility_rules: (plan.eligibility_rules || {}) as Json,
        is_default: plan.is_default || false,
        is_active: true,
        created_by: user?.id || null,
      };
      const { data, error } = await (supabase as any)
        .from('enterprise_incentive_plans')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-plans'] });
      toast({ title: 'Incentive plan created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create plan', description: error.message, variant: 'destructive' });
    },
  });

  // Update incentive plan
  const updatePlan = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<IncentivePlan> & { id: string }) => {
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (updates.plan_name !== undefined) updateData.plan_name = updates.plan_name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.incentive_type !== undefined) updateData.incentive_type = updates.incentive_type;
      if (updates.incentive_basis !== undefined) updateData.incentive_basis = updates.incentive_basis;
      if (updates.frequency !== undefined) updateData.frequency = updates.frequency;
      if (updates.min_target_percentage !== undefined) updateData.min_target_percentage = updates.min_target_percentage;
      if (updates.min_deal_value !== undefined) updateData.min_deal_value = updates.min_deal_value;
      if (updates.base_value !== undefined) updateData.base_value = updates.base_value;
      if (updates.percentage_value !== undefined) updateData.percentage_value = updates.percentage_value;
      if (updates.slabs !== undefined) updateData.slabs = updates.slabs as unknown as Json;
      if (updates.eligibility_rules !== undefined) updateData.eligibility_rules = updates.eligibility_rules as Json;
      if (updates.is_default !== undefined) updateData.is_default = updates.is_default;
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
      const { data, error } = await (supabase as any)
        .from('enterprise_incentive_plans')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-plans'] });
      toast({ title: 'Incentive plan updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update plan', description: error.message, variant: 'destructive' });
    },
  });

  // Create/Update branch rule
  const upsertBranchRule = useMutation({
    mutationFn: async (rule: Partial<BranchIncentiveRule> & { branch_id: string }) => {
      const upsertData = {
        branch_id: rule.branch_id,
        base_plan_id: rule.base_plan_id || null,
        override_slabs: (rule.override_slabs || null) as unknown as Json,
        override_targets: (rule.override_targets || null) as Json,
        max_incentive_cap: rule.max_incentive_cap || null,
        team_incentive_enabled: rule.team_incentive_enabled ?? true,
        team_incentive_pool_percentage: rule.team_incentive_pool_percentage ?? 10,
        is_active: rule.is_active ?? true,
        created_by: user?.id || null,
      };
      const { data, error } = await supabase
        .from('branch_incentive_rules')
        .upsert(upsertData, { onConflict: 'branch_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branch-incentive-rules'] });
      toast({ title: 'Branch rule saved' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to save branch rule', description: error.message, variant: 'destructive' });
    },
  });

  // Assign plan to user
  const assignPlanToUser = useMutation({
    mutationFn: async (assignment: Partial<UserIncentiveAssignment> & { user_id: string }) => {
      // Deactivate existing assignments
      await supabase
        .from('user_incentive_assignments')
        .update({ is_active: false })
        .eq('user_id', assignment.user_id)
        .eq('is_active', true);

      const { data, error } = await supabase
        .from('user_incentive_assignments')
        .insert({
          user_id: assignment.user_id,
          plan_id: assignment.plan_id,
          custom_target: assignment.custom_target,
          custom_percentage_override: assignment.custom_percentage_override,
          effective_from: assignment.effective_from || new Date().toISOString().split('T')[0],
          effective_until: assignment.effective_until,
          is_active: true,
          assigned_by: user?.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-incentive-assignments'] });
      toast({ title: 'Plan assigned to user' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign plan', description: error.message, variant: 'destructive' });
    },
  });

  // Approve calculation
  const approveCalculation = useMutation({
    mutationFn: async ({ id, nextStatus }: { id: string; nextStatus: 'branch_approved' | 'admin_approved' }) => {
      const { data, error } = await supabase
        .from('incentive_calculations')
        .update({
          status: nextStatus,
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-calculations'] });
      toast({ title: 'Incentive approved' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve', description: error.message, variant: 'destructive' });
    },
  });

  // Reject calculation
  const rejectCalculation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data, error } = await supabase
        .from('incentive_calculations')
        .update({
          status: 'rejected',
          rejection_reason: reason,
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-calculations'] });
      toast({ title: 'Incentive rejected' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to reject', description: error.message, variant: 'destructive' });
    },
  });

  // Mark as paid
  const markAsPaid = useMutation({
    mutationFn: async ({ id, paymentReference }: { id: string; paymentReference?: string }) => {
      const { data, error } = await supabase
        .from('incentive_calculations')
        .update({
          status: 'paid',
          paid_at: new Date().toISOString(),
          payment_reference: paymentReference,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-calculations'] });
      toast({ title: 'Marked as paid' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to mark as paid', description: error.message, variant: 'destructive' });
    },
  });

  // Create deal bonus rule
  const createDealBonusRule = useMutation({
    mutationFn: async (rule: Partial<DealBonusRule>) => {
      const insertData = {
        rule_name: rule.rule_name || '',
        description: rule.description || null,
        bonus_type: rule.bonus_type || 'fixed',
        bonus_value: rule.bonus_value || 0,
        criteria: (rule.criteria || {}) as Json,
        valid_from: rule.valid_from || new Date().toISOString().split('T')[0],
        valid_until: rule.valid_until || null,
        max_uses: rule.max_uses || null,
        is_active: true,
        created_by: user?.id || null,
      };
      const { data, error } = await supabase
        .from('deal_bonus_rules')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-bonus-rules'] });
      toast({ title: 'Deal bonus rule created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create rule', description: error.message, variant: 'destructive' });
    },
  });

  // Helper: Get config value
  const getConfigValue = (key: string): Record<string, unknown> | null => {
    const config = globalConfig.find(c => c.config_key === key);
    return config?.config_value || null;
  };

  // Helper: Get user's current plan
  const getUserPlan = (userId: string): IncentivePlan | null => {
    const assignment = userAssignments.find(a => a.user_id === userId && a.is_active);
    if (!assignment?.plan_id) return null;
    return plans.find(p => p.id === assignment.plan_id) || null;
  };

  // Helper: Calculate estimated incentive
  const calculateEstimatedIncentive = (achieved: number, plan: IncentivePlan): number => {
    if (plan.incentive_type === 'percentage') {
      return achieved * (plan.percentage_value / 100);
    } else if (plan.incentive_type === 'fixed') {
      return plan.base_value;
    } else if (plan.incentive_type === 'slab' && plan.slabs.length > 0) {
      const sortedSlabs = [...plan.slabs].sort((a, b) => b.min - a.min);
      for (const slab of sortedSlabs) {
        if (achieved >= slab.min && (slab.max === null || achieved <= slab.max)) {
          return slab.percentage ? achieved * (slab.percentage / 100) : (slab.fixed || 0);
        }
      }
    }
    return 0;
  };

  // Helper: Get pending approvals count
  const getPendingApprovalsCount = (): number => {
    if (isAdmin) {
      return calculations.filter(c => c.status === 'branch_approved').length;
    } else if (isBranchManager) {
      return calculations.filter(c => c.status === 'calculated').length;
    }
    return 0;
  };

  return {
    globalConfig,
    plans,
    branchRules,
    userAssignments,
    calculations,
    dealBonusRules,
    userSummary,
    isLoading: configLoading || plansLoading || branchRulesLoading || assignmentsLoading || calculationsLoading || bonusRulesLoading,
    summaryLoading,
    updateGlobalConfig,
    createPlan,
    updatePlan,
    upsertBranchRule,
    assignPlanToUser,
    approveCalculation,
    rejectCalculation,
    markAsPaid,
    createDealBonusRule,
    getConfigValue,
    getUserPlan,
    calculateEstimatedIncentive,
    getPendingApprovalsCount,
    isAdmin,
    isBranchManager,
  };
};
