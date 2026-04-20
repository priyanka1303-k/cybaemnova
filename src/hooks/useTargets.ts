import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type TargetPeriod = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'custom';
export type TargetType = 'revenue' | 'deal_count' | 'profit_margin';
export type RevenueBasis = 'eligible' | 'closed_won_amount';
export type AchievementStatus = 'on_track' | 'at_risk' | 'exceeded' | 'missed';

export interface Target {
  id: string;
  tenant_id: string;
  user_id: string;
  target_period: TargetPeriod;
  target_start_date: string;
  target_end_date: string;
  target_amount: number;
  target_type: TargetType;
  revenue_basis: RevenueBasis;
  deal_count_target: number | null;
  carry_forward_enabled: boolean;
  carried_forward_amount: number;
  manual_adjustment: number;
  manual_adjustment_reason: string | null;
  manual_adjustment_by: string | null;
  manual_adjustment_at: string | null;
  is_active: boolean;
  created_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Achievement {
  id: string;
  target_id: string;
  user_id: string;
  achieved_revenue: number;
  achieved_deal_count: number;
  effective_target: number;
  achievement_percent: number;
  remaining_amount: number;
  status: AchievementStatus;
  last_calculated_at: string;
}

export interface TargetWithAchievement extends Target {
  achievement?: Achievement;
  user_name?: string;
}

const isAdminRole = (role: string | null) =>
  role === 'admin' || role === 'tenant_admin' || role === 'founder' || role === 'branch_manager';

export const useTargets = (filters?: { userId?: string; activeOnly?: boolean }) => {
  const qc = useQueryClient();
  const { user, role } = useAuth();
  const canManageOthers = isAdminRole(role);

  // Targets + achievements + user names
  const targetsQuery = useQuery({
    queryKey: ['targets-v3', filters?.userId, filters?.activeOnly, user?.id, role],
    enabled: !!user,
    queryFn: async (): Promise<TargetWithAchievement[]> => {
      let q = supabase
        .from('user_sales_targets')
        .select('*')
        .order('target_start_date', { ascending: false });

      if (filters?.activeOnly) q = q.eq('is_active', true);
      if (filters?.userId) q = q.eq('user_id', filters.userId);
      else if (!canManageOthers && user?.id) q = q.eq('user_id', user.id);

      const { data, error } = await q;
      if (error) throw error;
      const targets = (data || []) as Target[];
      if (targets.length === 0) return [];

      const ids = targets.map(t => t.id);
      const userIds = Array.from(new Set(targets.map(t => t.user_id)));

      const [achRes, profilesRes] = await Promise.all([
        supabase.from('target_achievements').select('*').in('target_id', ids),
        supabase.from('profiles').select('id, full_name').in('id', userIds),
      ]);

      const achMap = new Map<string, Achievement>(
        (achRes.data || []).map((a: any) => [a.target_id, a as Achievement])
      );
      const nameMap = new Map<string, string>(
        (profilesRes.data || []).map((p: any) => [p.id, p.full_name])
      );

      return targets.map(t => ({
        ...t,
        achievement: achMap.get(t.id),
        user_name: nameMap.get(t.user_id),
      }));
    },
  });

  // History (last 12 periods, current user or selected)
  const historyQuery = useQuery({
    queryKey: ['targets-history', filters?.userId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const targetUser = filters?.userId || (canManageOthers ? null : user!.id);
      let q = supabase
        .from('user_sales_targets')
        .select('id, user_id, target_period, target_start_date, target_end_date, target_amount, target_type')
        .order('target_start_date', { ascending: false })
        .limit(24);
      if (targetUser) q = q.eq('user_id', targetUser);
      const { data: targets } = await q;
      if (!targets?.length) return [];
      const ids = targets.map(t => t.id);
      const { data: ach } = await supabase
        .from('target_achievements')
        .select('target_id, achieved_revenue, achievement_percent, effective_target')
        .in('target_id', ids);
      const m = new Map<string, any>((ach || []).map(a => [a.target_id, a]));
      return targets.map(t => ({
        ...t,
        achieved_revenue: m.get(t.id)?.achieved_revenue || 0,
        achievement_percent: m.get(t.id)?.achievement_percent || 0,
      }));
    },
  });

  const createTarget = useMutation({
    mutationFn: async (input: Partial<Target>) => {
      const { data: profile, error: pErr } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id as string)
        .maybeSingle();
      if (pErr) throw pErr;
      if (!profile?.tenant_id) throw new Error('No tenant found for user');
      const { error } = await supabase.from('user_sales_targets').insert({
        ...input,
        tenant_id: profile.tenant_id,
        created_by: user?.id,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['targets-v3'] });
      qc.invalidateQueries({ queryKey: ['targets-history'] });
      toast.success('Target created');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateTarget = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Target> & { id: string }) => {
      const { error } = await supabase.from('user_sales_targets').update(patch as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['targets-v3'] });
      toast.success('Target updated');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteTarget = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('user_sales_targets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['targets-v3'] });
      toast.success('Target deleted');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const adjustAchievement = useMutation({
    mutationFn: async ({ id, manual_adjustment, reason }: { id: string; manual_adjustment: number; reason: string }) => {
      const { error } = await supabase
        .from('user_sales_targets')
        .update({
          manual_adjustment,
          manual_adjustment_reason: reason,
          manual_adjustment_by: user?.id,
          manual_adjustment_at: new Date().toISOString(),
        } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['targets-v3'] });
      toast.success('Achievement adjusted');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const recompute = useMutation({
    mutationFn: async (targetId: string) => {
      const { error } = await supabase.rpc('recompute_target_achievement' as any, { _target_id: targetId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['targets-v3'] }),
  });

  const carryForward = useMutation({
    mutationFn: async (targetId: string) => {
      const { data, error } = await supabase.rpc('apply_carry_forward' as any, { _target_id: targetId });
      if (error) throw error;
      return data;
    },
    onSuccess: (newId) => {
      qc.invalidateQueries({ queryKey: ['targets-v3'] });
      toast.success(newId ? 'Rolled deficit to next period' : 'Nothing to carry forward');
    },
    onError: (e: any) => toast.error(e.message),
  });

  return {
    targets: targetsQuery.data || [],
    isLoading: targetsQuery.isLoading,
    history: historyQuery.data || [],
    canManageOthers,
    createTarget,
    updateTarget,
    deleteTarget,
    adjustAchievement,
    recompute,
    carryForward,
  };
};

export const useAssignableUsers = () => {
  return useQuery({
    queryKey: ['assignable-users-targets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .order('full_name');
      if (error) throw error;
      return data || [];
    },
  });
};

export const PERIOD_LABELS: Record<TargetPeriod, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  half_yearly: 'Half-Yearly',
  yearly: 'Yearly',
  custom: 'Custom',
};

export const TYPE_LABELS: Record<TargetType, string> = {
  revenue: 'Revenue',
  deal_count: 'Deal Count',
  profit_margin: 'Profit Margin',
};

export const BASIS_LABELS: Record<RevenueBasis, string> = {
  eligible: 'Eligible (paid + received milestones)',
  closed_won_amount: 'All closed-won (full deal amount)',
};

export const STATUS_COLOR: Record<AchievementStatus, string> = {
  on_track: 'text-amber-600 bg-amber-500/10 border-amber-500/30',
  at_risk: 'text-red-600 bg-red-500/10 border-red-500/30',
  exceeded: 'text-green-600 bg-green-500/10 border-green-500/30',
  missed: 'text-muted-foreground bg-muted border-border',
};
