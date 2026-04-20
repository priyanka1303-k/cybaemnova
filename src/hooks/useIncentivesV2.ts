import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export type PayoutStatus =
  | 'draft'
  | 'calculated'
  | 'pending_manager'
  | 'pending_admin'
  | 'approved'
  | 'paid'
  | 'rejected';

export type PeriodType = 'monthly' | 'quarterly' | 'yearly';

export interface IncentiveRecordV2 {
  id: string;
  tenant_id: string | null;
  user_id: string;
  rule_id: string | null;
  period_type: PeriodType;
  period_start: string;
  period_end: string;
  target_value: number | null;
  achieved_value: number | null;
  slab_achieved: string | null;
  incentive_amount: number | null;
  deductions: number | null;
  final_amount: number | null;
  payout_status: PayoutStatus;
  deal_ids: string[] | null;
  manager_reviewed_by: string | null;
  manager_reviewed_at: string | null;
  manager_notes: string | null;
  admin_reviewed_by: string | null;
  admin_reviewed_at: string | null;
  admin_notes: string | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WalletV2 {
  total_earned: number;
  total_pending: number;
  total_approved: number;
  total_paid: number;
  total_deductions: number;
}

export const useIncentivesV2 = (opts?: { scope?: 'me' | 'all'; periodType?: PeriodType }) => {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const isAdminOrManager = role === 'admin' || role === 'branch_manager' || (role as string) === 'sales_manager';
  const scope = opts?.scope ?? (isAdminOrManager ? 'all' : 'me');

  const recordsQuery = useQuery({
    queryKey: ['incentives_v2', scope, opts?.periodType, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      let q = supabase
        .from('period_incentive_records')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(500);
      if (scope === 'me' && user?.id) q = q.eq('user_id', user.id);
      if (opts?.periodType) q = q.eq('period_type', opts.periodType);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as IncentiveRecordV2[];
    },
    staleTime: 30_000,
  });

  const walletQuery = useQuery({
    queryKey: ['incentive_wallet_v2', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('incentive_wallet')
        .select('total_earned,total_pending,total_approved,total_paid,total_deductions')
        .eq('user_id', user!.id)
        .maybeSingle();
      return (data ?? { total_earned: 0, total_pending: 0, total_approved: 0, total_paid: 0, total_deductions: 0 }) as WalletV2;
    },
    staleTime: 30_000,
  });

  const recalculate = useMutation({
    mutationFn: async (vars?: { user_id?: string; period_type?: PeriodType }) => {
      const { data, error } = await supabase.functions.invoke('recalc-incentives', { body: vars ?? {} });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      qc.invalidateQueries({ queryKey: ['incentive_wallet_v2'] });
      toast({ title: 'Incentives recalculated' });
    },
    onError: (e: Error) => toast({ title: 'Recalculation failed', description: e.message, variant: 'destructive' }),
  });

  const submitForApproval = useMutation({
    mutationFn: async (recordId: string) => {
      const { error } = await supabase
        .from('period_incentive_records')
        .update({ payout_status: 'pending_manager' })
        .eq('id', recordId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      toast({ title: 'Submitted for manager approval' });
    },
  });

  const managerApprove = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      const { error } = await supabase
        .from('period_incentive_records')
        .update({
          payout_status: 'pending_admin',
          manager_reviewed_by: user?.id,
          manager_reviewed_at: new Date().toISOString(),
          manager_notes: notes ?? null,
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      toast({ title: 'Approved — sent to Admin' });
    },
  });

  const adminApprove = useMutation({
    mutationFn: async ({ id, notes, deductions }: { id: string; notes?: string; deductions?: number }) => {
      const updates: Record<string, unknown> = {
        payout_status: 'approved',
        admin_reviewed_by: user?.id,
        admin_reviewed_at: new Date().toISOString(),
        admin_notes: notes ?? null,
        approved_by: user?.id,
        approved_at: new Date().toISOString(),
      };
      if (typeof deductions === 'number') updates.deductions = deductions;
      const { error } = await supabase.from('period_incentive_records').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      qc.invalidateQueries({ queryKey: ['incentive_wallet_v2'] });
      toast({ title: 'Approved by Admin' });
    },
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from('period_incentive_records')
        .update({ payout_status: 'rejected', rejection_reason: reason })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      toast({ title: 'Rejected' });
    },
  });

  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('period_incentive_records')
        .update({ payout_status: 'paid', paid_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incentives_v2'] });
      qc.invalidateQueries({ queryKey: ['incentive_wallet_v2'] });
      toast({ title: 'Marked as paid' });
    },
  });

  return {
    records: recordsQuery.data ?? [],
    wallet: walletQuery.data ?? { total_earned: 0, total_pending: 0, total_approved: 0, total_paid: 0, total_deductions: 0 },
    isLoading: recordsQuery.isLoading || walletQuery.isLoading,
    recalculate,
    submitForApproval,
    managerApprove,
    adminApprove,
    reject,
    markPaid,
    isAdminOrManager,
  };
};
