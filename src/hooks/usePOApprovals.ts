import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { notifyByRoles } from '@/lib/moduleNotifications';

export interface POApproval {
  id: string;
  tenant_id: string;
  purchase_order_id: string;
  approval_level_id: string | null;
  level_order: number;
  approver_id: string | null;
  status: 'pending' | 'approved' | 'rejected';
  comments: string | null;
  acted_at: string | null;
  created_at: string;
  approver?: { full_name: string } | null;
}

export interface POApprovalLevel {
  id: string;
  tenant_id: string;
  level_order: number;
  level_name: string;
  min_amount: number;
  max_amount: number | null;
  required_role: string;
  is_active: boolean;
}

export interface POStatusHistory {
  id: string;
  purchase_order_id: string;
  from_status: string | null;
  to_status: string;
  changed_by: string | null;
  comments: string | null;
  metadata: any;
  created_at: string;
  changer?: { full_name: string } | null;
}

export const usePOApprovals = (poId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'po_approvals', queryKeys: [['po_approvals', poId]] });
  useRealtimeSync({ table: 'po_status_history', queryKeys: [['po_status_history', poId]] });

  const approvalsQuery = useQuery({
    queryKey: ['po_approvals', poId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('po_approvals')
        .select('*, approver:profiles!po_approvals_approver_id_fkey(full_name)')
        .eq('purchase_order_id', poId!)
        .order('level_order');
      if (error) throw error;
      return (data as unknown as POApproval[]) || [];
    },
    enabled: !!user && !!poId,
  });

  const historyQuery = useQuery({
    queryKey: ['po_status_history', poId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('po_status_history')
        .select('*, changer:profiles!po_status_history_changed_by_fkey(full_name)')
        .eq('purchase_order_id', poId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data as unknown as POStatusHistory[]) || [];
    },
    enabled: !!user && !!poId,
  });

  const levelsQuery = useQuery({
    queryKey: ['po_approval_levels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('po_approval_levels')
        .select('*')
        .eq('is_active', true)
        .order('level_order');
      if (error) throw error;
      return (data as unknown as POApprovalLevel[]) || [];
    },
    enabled: !!user,
  });

  const submitForApproval = useMutation({
    mutationFn: async ({ poId, grandTotal }: { poId: string; grandTotal: number }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const tenantId = profile?.tenant_id;

      // Get applicable approval levels
      const levels = (levelsQuery.data || []).filter(l =>
        grandTotal >= (l.min_amount || 0) && (l.max_amount === null || grandTotal <= l.max_amount)
      );

      const effectiveLevels = levels.length > 0 ? levels : [{
        id: null,
        level_order: 1,
        level_name: 'Manager Approval',
        required_role: 'purchase_manager',
      }];

      // Create approval records
      for (const level of effectiveLevels) {
        await supabase.from('po_approvals').insert({
          tenant_id: tenantId,
          purchase_order_id: poId,
          approval_level_id: level.id,
          level_order: level.level_order,
          status: 'pending',
        } as any);
      }

      // Update PO status
      await supabase.from('purchase_orders').update({
        status: 'pending_approval',
        updated_at: new Date().toISOString(),
      } as any).eq('id', poId);

      // Log status change
      await supabase.from('po_status_history').insert({
        tenant_id: tenantId,
        purchase_order_id: poId,
        from_status: 'draft',
        to_status: 'pending_approval',
        changed_by: user!.id,
        comments: 'Submitted for approval',
      } as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['po_approvals'] });
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      qc.invalidateQueries({ queryKey: ['po_status_history'] });
      toast({ title: 'Submitted for approval' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'purchase_manager'],
        eventType: 'po_approval_requested',
        title: 'PO Approval Required',
        message: 'A purchase order has been submitted for your approval.',
        module: 'purchase',
        entityType: 'purchase_order',
      });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const approveLevel = useMutation({
    mutationFn: async ({ approvalId, poId, comments }: { approvalId: string; poId: string; comments?: string }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();

      // Update approval record
      await supabase.from('po_approvals').update({
        status: 'approved',
        approver_id: user!.id,
        comments: comments || null,
        acted_at: new Date().toISOString(),
      } as any).eq('id', approvalId);

      // Check if all levels are approved
      const { data: allApprovals } = await supabase
        .from('po_approvals')
        .select('status')
        .eq('purchase_order_id', poId);

      const allApproved = allApprovals?.every(a =>
        a.status === 'approved' || (a as any).id === approvalId
      );

      if (allApproved) {
        await supabase.from('purchase_orders').update({
          status: 'approved',
          approved_by: user!.id,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any).eq('id', poId);

        await supabase.from('po_status_history').insert({
          tenant_id: profile?.tenant_id,
          purchase_order_id: poId,
          from_status: 'pending_approval',
          to_status: 'approved',
          changed_by: user!.id,
          comments: 'All approval levels cleared',
        } as any);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['po_approvals'] });
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      qc.invalidateQueries({ queryKey: ['po_status_history'] });
      toast({ title: 'Approval granted' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const rejectLevel = useMutation({
    mutationFn: async ({ approvalId, poId, comments }: { approvalId: string; poId: string; comments: string }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();

      await supabase.from('po_approvals').update({
        status: 'rejected',
        approver_id: user!.id,
        comments,
        acted_at: new Date().toISOString(),
      } as any).eq('id', approvalId);

      await supabase.from('purchase_orders').update({
        status: 'rejected',
        updated_at: new Date().toISOString(),
      } as any).eq('id', poId);

      await supabase.from('po_status_history').insert({
        tenant_id: profile?.tenant_id,
        purchase_order_id: poId,
        from_status: 'pending_approval',
        to_status: 'rejected',
        changed_by: user!.id,
        comments: `Rejected: ${comments}`,
      } as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['po_approvals'] });
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      qc.invalidateQueries({ queryKey: ['po_status_history'] });
      toast({ title: 'PO Rejected' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updatePOStatus = useMutation({
    mutationFn: async ({ poId, fromStatus, toStatus, comments }: { poId: string; fromStatus: string; toStatus: string; comments?: string }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();

      await supabase.from('purchase_orders').update({
        status: toStatus,
        updated_at: new Date().toISOString(),
      } as any).eq('id', poId);

      await supabase.from('po_status_history').insert({
        tenant_id: profile?.tenant_id,
        purchase_order_id: poId,
        from_status: fromStatus,
        to_status: toStatus,
        changed_by: user!.id,
        comments: comments || null,
      } as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      qc.invalidateQueries({ queryKey: ['po_status_history'] });
      toast({ title: 'Status updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return {
    approvals: approvalsQuery.data || [],
    history: historyQuery.data || [],
    levels: levelsQuery.data || [],
    approvalsLoading: approvalsQuery.isLoading,
    historyLoading: historyQuery.isLoading,
    submitForApproval,
    approveLevel,
    rejectLevel,
    updatePOStatus,
  };
};
