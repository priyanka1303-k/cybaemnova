import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// ============================================================
// TYPES
// ============================================================

export interface UserSalesTarget {
  id: string;
  tenant_id: string;
  user_id: string;
  target_period: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly';
  target_start_date: string;
  target_end_date: string;
  target_amount: number;
  target_type: 'revenue' | 'deal_count' | 'profit_margin';
  is_active: boolean;
  created_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  user_name?: string;
}

export interface IncentivePlan {
  id: string;
  tenant_id: string;
  plan_name: string;
  applicable_role_key: string;
  calculation_type: 'percentage' | 'fixed' | 'slab_based';
  unlock_condition: 'after_target' | 'partial_target' | 'milestone';
  unlock_percentage: number;
  recurring_bonus: boolean;
  is_active: boolean;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  slabs?: IncentiveSlab[];
}

export interface IncentiveSlab {
  id: string;
  tenant_id: string;
  plan_id: string;
  min_percentage_achievement: number;
  max_percentage_achievement: number | null;
  incentive_percentage: number;
  fixed_bonus: number;
  label: string | null;
  created_at: string;
}

export interface UserIncentiveTracking {
  id: string;
  tenant_id: string;
  user_id: string;
  target_id: string | null;
  plan_id: string | null;
  period_start: string;
  period_end: string;
  achieved_amount: number;
  achievement_percentage: number;
  slab_label: string | null;
  calculated_incentive: number;
  incentive_status: 'locked' | 'unlocked' | 'approved' | 'paid' | 'rejected';
  calculation_reason: string | null;
  calculated_at: string;
  updated_at: string;
  user_name?: string;
}

export interface TeamTarget {
  id: string;
  tenant_id: string;
  team_name: string;
  manager_id: string | null;
  target_amount: number;
  target_type: 'revenue' | 'deal_count' | 'profit_margin';
  period_start: string;
  period_end: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamIncentiveDistribution {
  id: string;
  tenant_id: string;
  team_id: string | null;
  total_team_incentive: number;
  achieved_amount: number;
  achievement_percentage: number;
  distribution_logic: 'equal' | 'weighted_by_revenue' | 'manager_bonus';
  payout_status: 'pending' | 'approved' | 'paid';
  period_start: string;
  period_end: string;
  created_at: string;
}

export interface AIPerformanceBonus {
  id: string;
  tenant_id: string;
  user_id: string;
  ai_score: number;
  bonus_amount: number;
  calculation_reason: string | null;
  win_rate_improvement: number | null;
  sales_cycle_reduction: number | null;
  upsell_success_rate: number | null;
  churn_prevention_score: number | null;
  payout_status: 'pending' | 'approved' | 'paid';
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  user_name?: string;
}

export interface IncentiveApproval {
  id: string;
  tenant_id: string;
  incentive_tracking_id: string | null;
  ai_bonus_id: string | null;
  approved_by: string | null;
  approval_status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  approved_at: string | null;
  created_at: string;
  tracking?: UserIncentiveTracking;
}

// ============================================================
// SLAB CALCULATION UTILITY
// ============================================================
export const calculateSlabIncentive = (
  achievedAmount: number,
  targetAmount: number,
  slabs: IncentiveSlab[],
  plan: IncentivePlan
): { amount: number; slabLabel: string; achievementPct: number } => {
  const achievementPct = targetAmount > 0 ? (achievedAmount / targetAmount) * 100 : 0;

  if (plan.unlock_condition === 'after_target' && achievementPct < plan.unlock_percentage) {
    return { amount: 0, slabLabel: 'Below threshold', achievementPct };
  }

  if (plan.calculation_type === 'percentage') {
    const slab = slabs.find(s => achievementPct >= s.min_percentage_achievement &&
      (s.max_percentage_achievement === null || achievementPct <= s.max_percentage_achievement));
    if (slab) {
      return {
        amount: (achievedAmount * slab.incentive_percentage) / 100,
        slabLabel: slab.label || `${slab.incentive_percentage}%`,
        achievementPct
      };
    }
  }

  if (plan.calculation_type === 'fixed') {
    const slab = slabs.find(s => achievementPct >= s.min_percentage_achievement);
    if (slab) {
      return { amount: slab.fixed_bonus, slabLabel: slab.label || 'Fixed bonus', achievementPct };
    }
  }

  if (plan.calculation_type === 'slab_based') {
    const sorted = [...slabs].sort((a, b) => b.min_percentage_achievement - a.min_percentage_achievement);
    const slab = sorted.find(s => achievementPct >= s.min_percentage_achievement);
    if (slab) {
      const incentive = slab.incentive_percentage
        ? (achievedAmount * slab.incentive_percentage) / 100
        : slab.fixed_bonus;
      return { amount: incentive, slabLabel: slab.label || `${slab.min_percentage_achievement}%+`, achievementPct };
    }
  }

  return { amount: 0, slabLabel: 'No applicable slab', achievementPct };
};

// ============================================================
// MAIN HOOK
// ============================================================
export const useIncentiveEngine = () => {
  const queryClient = useQueryClient();
  const { tenantId, user } = useAuth();

  // ---------- USER SALES TARGETS ----------
  const { data: targets = [], isLoading: targetsLoading } = useQuery({
    queryKey: ['user-sales-targets', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_sales_targets')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const userIds = [...new Set((data || []).map(t => t.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);
      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      return (data || []).map(t => ({ ...t, user_name: nameMap.get(t.user_id) })) as UserSalesTarget[];
    },
    enabled: !!tenantId,
  });

  // ---------- INCENTIVE PLANS ----------
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['enterprise-incentive-plans', tenantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('enterprise_incentive_plans')
        .select('*')
        .eq('is_active', true)
        .order('plan_name');
      if (error) throw error;
      return (data || []) as IncentivePlan[];
    },
    enabled: !!tenantId,
    staleTime: 5 * 60 * 1000,
  });

  // ---------- INCENTIVE SLABS ----------
  const { data: slabs = [], isLoading: slabsLoading } = useQuery({
    queryKey: ['enterprise-incentive-slabs', tenantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('enterprise_incentive_slabs')
        .select('*')
        .order('min_percentage_achievement');
      if (error) throw error;
      return (data || []) as IncentiveSlab[];
    },
    enabled: !!tenantId,
    staleTime: 5 * 60 * 1000,
  });

  // ---------- INCENTIVE TRACKING ----------
  const { data: trackingRecords = [], isLoading: trackingLoading } = useQuery({
    queryKey: ['user-incentive-tracking', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_incentive_tracking')
        .select('*')
        .order('calculated_at', { ascending: false })
        .limit(200);
      if (error) throw error;

      const userIds = [...new Set((data || []).map(t => t.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);
      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      return (data || []).map(t => ({ ...t, user_name: nameMap.get(t.user_id) })) as UserIncentiveTracking[];
    },
    enabled: !!tenantId,
  });

  // ---------- CLOSURES FOR TARGET ACHIEVEMENT (eligible only) ----------
  const { data: closuresForTargets = [] } = useQuery({
    queryKey: ['closures-for-targets', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('closures')
        .select('id, assigned_to, amount, payment_status, is_archived, created_at')
        .eq('is_archived', false)
        .in('payment_status', ['paid', 'partial'])
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
    staleTime: 2 * 60 * 1000,
  });

  // ---------- MILESTONES for any partial-payment closures (for accurate eligible revenue) ----------
  const { data: milestonesByClosure } = useQuery({
    queryKey: ['milestones-for-targets', tenantId, closuresForTargets.map(c => c.id).join(',')],
    queryFn: async () => {
      const partialIds = closuresForTargets.filter(c => c.payment_status === 'partial').map(c => c.id);
      const { fetchMilestonesMap } = await import('@/lib/dealEligibility');
      return partialIds.length ? await fetchMilestonesMap(partialIds) : new Map();
    },
    enabled: !!tenantId && closuresForTargets.length > 0,
  });

  // Helper: compute achievement for a target from eligible closures
  const getTargetAchievement = (target: UserSalesTarget) => {
    const userClosures = closuresForTargets.filter(c => {
      if (c.assigned_to !== target.user_id) return false;
      const closureDate = new Date(c.created_at);
      const start = new Date(target.target_start_date);
      const end = new Date(target.target_end_date);
      end.setHours(23, 59, 59, 999);
      return closureDate >= start && closureDate <= end;
    });

    if (target.target_type === 'deal_count') {
      const count = userClosures.length;
      return { achieved: count, percentage: target.target_amount > 0 ? (count / target.target_amount) * 100 : 0 };
    }
    // revenue or profit_margin — use eligible revenue (paid full + partial via milestones)
    const total = userClosures.reduce((sum, c) => {
      if (c.payment_status === 'paid') return sum + Number(c.amount || 0);
      if (c.payment_status === 'partial') {
        const ms = milestonesByClosure?.get(c.id) || [];
        return sum + ms.reduce((s: number, m: any) => s + Number(m.received_amount || 0), 0);
      }
      return sum;
    }, 0);
    return { achieved: total, percentage: target.target_amount > 0 ? (total / target.target_amount) * 100 : 0 };
  };


  // ---------- TEAM TARGETS ----------
  const { data: teamTargets = [], isLoading: teamTargetsLoading } = useQuery({
    queryKey: ['team-targets', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_targets')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as TeamTarget[];
    },
    enabled: !!tenantId,
  });

  // ---------- TEAM INCENTIVE DISTRIBUTIONS ----------
  const { data: teamDistributions = [], isLoading: teamDistLoading } = useQuery({
    queryKey: ['team-incentive-distribution', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_incentive_distribution')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as TeamIncentiveDistribution[];
    },
    enabled: !!tenantId,
  });

  // ---------- AI PERFORMANCE BONUS ----------
  const { data: aiBonus = [], isLoading: aiBonusLoading } = useQuery({
    queryKey: ['ai-performance-bonus', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_performance_bonus')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;

      const userIds = [...new Set((data || []).map(t => t.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);
      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      return (data || []).map(t => ({ ...t, user_name: nameMap.get(t.user_id) })) as AIPerformanceBonus[];
    },
    enabled: !!tenantId,
  });

  // ---------- INCENTIVE APPROVALS ----------
  const { data: approvals = [], isLoading: approvalsLoading } = useQuery({
    queryKey: ['incentive-approvals', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incentive_approvals')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as IncentiveApproval[];
    },
    enabled: !!tenantId,
  });

  // ============================================================
  // MUTATIONS
  // ============================================================

  const createTarget = useMutation({
    mutationFn: async (data: Omit<UserSalesTarget, 'id' | 'created_at' | 'updated_at' | 'user_name'>) => {
      const { error } = await supabase.from('user_sales_targets').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-sales-targets'] });
      toast.success('Target created successfully');
    },
    onError: (e: Error) => toast.error('Failed to create target: ' + e.message),
  });

  const updateTarget = useMutation({
    mutationFn: async ({ id, ...data }: Partial<UserSalesTarget> & { id: string }) => {
      const { error } = await supabase.from('user_sales_targets').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-sales-targets'] });
      toast.success('Target updated');
    },
    onError: (e: Error) => toast.error('Failed to update target: ' + e.message),
  });

  const deleteTarget = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('user_sales_targets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-sales-targets'] });
      toast.success('Target deleted');
    },
    onError: (e: Error) => toast.error('Failed to delete target: ' + e.message),
  });

  const createPlan = useMutation({
    mutationFn: async (data: Omit<IncentivePlan, 'id' | 'created_at' | 'updated_at' | 'slabs'>) => {
      const { error } = await (supabase as any).from('enterprise_incentive_plans').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-plans'] });
      toast.success('Incentive plan created');
    },
    onError: (e: Error) => toast.error('Failed to create plan: ' + e.message),
  });

  const updatePlan = useMutation({
    mutationFn: async ({ id, ...data }: Partial<IncentivePlan> & { id: string }) => {
      const { error } = await (supabase as any).from('enterprise_incentive_plans').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-plans'] });
      toast.success('Plan updated');
    },
    onError: (e: Error) => toast.error('Failed to update plan: ' + e.message),
  });

  const deletePlan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('enterprise_incentive_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-plans'] });
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-slabs'] });
      toast.success('Plan deleted');
    },
    onError: (e: Error) => toast.error('Failed to delete plan: ' + e.message),
  });

  const createSlab = useMutation({
    mutationFn: async (data: Omit<IncentiveSlab, 'id' | 'created_at'>) => {
      const { error } = await (supabase as any).from('enterprise_incentive_slabs').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-slabs'] });
      toast.success('Slab added');
    },
    onError: (e: Error) => toast.error('Failed to add slab: ' + e.message),
  });

  const deleteSlab = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('enterprise_incentive_slabs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprise-incentive-slabs'] });
      toast.success('Slab removed');
    },
    onError: (e: Error) => toast.error('Failed to remove slab: ' + e.message),
  });

  const createTeamTarget = useMutation({
    mutationFn: async (data: Omit<TeamTarget, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase.from('team_targets').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-targets'] });
      toast.success('Team target created');
    },
    onError: (e: Error) => toast.error('Failed to create team target: ' + e.message),
  });

  const createTeamDistribution = useMutation({
    mutationFn: async (data: Omit<TeamIncentiveDistribution, 'id' | 'created_at'>) => {
      const { error } = await supabase.from('team_incentive_distribution').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-incentive-distribution'] });
      toast.success('Team distribution saved');
    },
    onError: (e: Error) => toast.error('Failed: ' + e.message),
  });

  const createAIBonus = useMutation({
    mutationFn: async (data: Omit<AIPerformanceBonus, 'id' | 'created_at' | 'user_name'>) => {
      const { error } = await supabase.from('ai_performance_bonus').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-performance-bonus'] });
      toast.success('AI bonus created');
    },
    onError: (e: Error) => toast.error('Failed: ' + e.message),
  });

  const approveIncentive = useMutation({
    mutationFn: async ({ approvalId, trackingId }: { approvalId: string; trackingId: string }) => {
      const { error: approvalError } = await supabase
        .from('incentive_approvals')
        .update({ approval_status: 'approved', approved_by: user?.id, approved_at: new Date().toISOString() })
        .eq('id', approvalId);
      if (approvalError) throw approvalError;

      const { error: trackingError } = await supabase
        .from('user_incentive_tracking')
        .update({ incentive_status: 'approved' })
        .eq('id', trackingId);
      if (trackingError) throw trackingError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['user-incentive-tracking'] });
      toast.success('Incentive approved');
    },
    onError: (e: Error) => toast.error('Failed to approve: ' + e.message),
  });

  const rejectIncentive = useMutation({
    mutationFn: async ({ approvalId, trackingId, reason }: { approvalId: string; trackingId: string; reason: string }) => {
      const { error: approvalError } = await supabase
        .from('incentive_approvals')
        .update({ approval_status: 'rejected', approved_by: user?.id, rejection_reason: reason, approved_at: new Date().toISOString() })
        .eq('id', approvalId);
      if (approvalError) throw approvalError;

      const { error: trackingError } = await supabase
        .from('user_incentive_tracking')
        .update({ incentive_status: 'rejected' })
        .eq('id', trackingId);
      if (trackingError) throw trackingError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['user-incentive-tracking'] });
      toast.success('Incentive rejected');
    },
    onError: (e: Error) => toast.error('Failed to reject: ' + e.message),
  });

  const markAsPaid = useMutation({
    mutationFn: async (trackingId: string) => {
      const { error } = await supabase
        .from('user_incentive_tracking')
        .update({ incentive_status: 'paid' })
        .eq('id', trackingId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-incentive-tracking'] });
      toast.success('Marked as paid');
    },
    onError: (e: Error) => toast.error('Failed: ' + e.message),
  });

  const createApprovalRequest = useMutation({
    mutationFn: async (data: { tenant_id: string; incentive_tracking_id: string; ai_bonus_id?: string }) => {
      const { error } = await supabase.from('incentive_approvals').insert({
        ...data,
        approval_status: 'pending',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incentive-approvals'] });
      toast.success('Approval request submitted');
    },
    onError: (e: Error) => toast.error('Failed: ' + e.message),
  });

  // ============================================================
  // DERIVED DATA
  // ============================================================
  const getSlabsForPlan = (planId: string) => slabs.filter(s => s.plan_id === planId);

  const getTargetsForUser = (userId: string) => targets.filter(t => t.user_id === userId && t.is_active);

  const getTrackingForUser = (userId: string) => trackingRecords.filter(t => t.user_id === userId);

  const pendingApprovals = approvals.filter(a => a.approval_status === 'pending');

  const totalIncentivePaid = trackingRecords
    .filter(t => t.incentive_status === 'paid')
    .reduce((sum, t) => sum + t.calculated_incentive, 0);

  const totalIncentivePending = trackingRecords
    .filter(t => t.incentive_status === 'unlocked' || t.incentive_status === 'approved')
    .reduce((sum, t) => sum + t.calculated_incentive, 0);

  const isLoading = targetsLoading || plansLoading || slabsLoading || trackingLoading ||
    teamTargetsLoading || teamDistLoading || aiBonusLoading || approvalsLoading;

  return {
    // Data
    targets, plans, slabs, trackingRecords, teamTargets, teamDistributions, aiBonus, approvals,
    pendingApprovals, totalIncentivePaid, totalIncentivePending, isLoading,
    closuresForTargets,
    // Helpers
    getSlabsForPlan, getTargetsForUser, getTrackingForUser, calculateSlabIncentive, getTargetAchievement,
    // Mutations
    createTarget, updateTarget, deleteTarget,
    createPlan, updatePlan, deletePlan,
    createSlab, deleteSlab,
    createTeamTarget, createTeamDistribution,
    createAIBonus,
    approveIncentive, rejectIncentive, markAsPaid, createApprovalRequest,
  };
};
