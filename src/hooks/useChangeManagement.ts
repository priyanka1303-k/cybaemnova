import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const useChangeRequests = (filters?: { status?: string; from?: string; to?: string }) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['change-requests', tenantId, filters],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase.from('change_requests' as any).select('*').order('scheduled_start', { ascending: true, nullsFirst: false });
      if (filters?.status) q = q.eq('status', filters.status);
      if (filters?.from) q = q.gte('scheduled_start', filters.from);
      if (filters?.to) q = q.lte('scheduled_start', filters.to);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });
};

export const useChangeApprovals = (changeRequestId?: string) => {
  return useQuery({
    queryKey: ['change-approvals', changeRequestId],
    enabled: !!changeRequestId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_approvals' as any).select('*').eq('change_request_id', changeRequestId!).order('created_at');
      if (error) throw error;
      return data || [];
    },
  });
};

export const useCabMembers = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['cab-members', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_advisory_board' as any).select('*').eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
  });
};

export const useChangeRiskAssessment = (changeRequestId?: string) => {
  return useQuery({
    queryKey: ['change-risk', changeRequestId],
    enabled: !!changeRequestId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_risk_assessments' as any).select('*').eq('change_request_id', changeRequestId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useSubmitApproval = (changeRequestId: string) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ decision, comments }: { decision: 'approved' | 'rejected' | 'abstain'; comments?: string }) => {
      const { data: existing } = await supabase.from('change_approvals' as any).select('id').eq('change_request_id', changeRequestId).eq('approver_id', user?.id).maybeSingle();
      const existingRow = existing as any;
      const payload: any = { decision, comments, decided_at: new Date().toISOString() };
      if (existingRow?.id) {
        const { error } = await supabase.from('change_approvals' as any).update(payload).eq('id', existingRow.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('change_approvals' as any).insert({ ...payload, tenant_id: tenantId, change_request_id: changeRequestId, approver_id: user?.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['change-approvals', changeRequestId] });
      qc.invalidateQueries({ queryKey: ['change-requests'] });
      toast({ title: 'Decision recorded' });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};

export const useSaveRiskAssessment = (changeRequestId: string) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (assessment: any) => {
      const payload = { ...assessment, tenant_id: tenantId, change_request_id: changeRequestId, assessed_by: user?.id };
      if (assessment.id) {
        const { error } = await supabase.from('change_risk_assessments' as any).update(payload).eq('id', assessment.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('change_risk_assessments' as any).insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['change-risk', changeRequestId] }); toast({ title: 'Risk assessment saved' }); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};

export const useRequestApprovals = () => {
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ changeRequestId, approverIds }: { changeRequestId: string; approverIds: string[] }) => {
      const rows = approverIds.map(aid => ({ tenant_id: tenantId, change_request_id: changeRequestId, approver_id: aid, decision: 'pending' }));
      if (rows.length) {
        const { error } = await supabase.from('change_approvals' as any).insert(rows);
        if (error) throw error;
      }
      const { error: eUp } = await supabase.from('change_requests' as any).update({ status: 'pending_approval' }).eq('id', changeRequestId);
      if (eUp) throw eUp;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['change-approvals', vars.changeRequestId] });
      qc.invalidateQueries({ queryKey: ['change-requests'] });
      toast({ title: 'Approval requests sent' });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};
