import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { SCORE_WEIGHTS, SECTIONS, ratingToScore } from '@/lib/appraisal/sections';

const sb: any = supabase;

export interface AppraisalCycle {
  id: string; tenant_id: string; name: string;
  period_start: string; period_end: string;
  status: 'draft' | 'active' | 'closed';
  description: string | null; department_ids: string[] | null;
  created_at: string; updated_at: string;
}

export interface Appraisal {
  id: string; tenant_id: string; cycle_id: string;
  template_id: string | null;
  employee_user_id: string; employee_hr_id: string | null;
  department_key: string | null; designation: string | null;
  manager_user_id: string | null; dept_head_user_id: string | null;
  status: string;
  self_score: number | null; manager_score: number | null;
  dept_head_score: number | null; hr_score: number | null;
  attendance_score: number | null; learning_score: number | null;
  final_score: number | null; final_rating: string | null;
  promotion_recommended: boolean; increment_recommended_pct: number | null;
  manager_strengths: string | null; manager_improvements: string | null;
  manager_comments: string | null; dept_head_comments: string | null;
  hr_comments: string | null; ceo_comments: string | null;
  employee_acknowledgement: string | null; acknowledged_at: string | null;
  self_submitted_at: string | null; manager_reviewed_at: string | null;
  dept_head_reviewed_at: string | null; hr_reviewed_at: string | null;
  final_approved_at: string | null;
  created_at: string; updated_at: string;
}

export interface AppraisalResponse {
  id: string; appraisal_id: string; section_key: string; item_key: string;
  item_label: string | null;
  self_rating: number | null; self_comment: string | null;
  manager_rating: number | null; manager_comment: string | null;
  evidence_urls: string[] | null;
}

export interface AppraisalGoal {
  id: string; appraisal_id: string; goal_title: string;
  target: string | null; achievement: string | null;
  completion_pct: number | null; business_impact: string | null;
  evidence_url: string | null; manager_rating: number | null;
  weight: number | null; sort_order: number;
}

export const useAppraisalCycles = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['appraisal_cycles', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_cycles').select('*')
        .eq('tenant_id', tenantId).order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as AppraisalCycle[];
    },
  });
};

export const useUpsertCycle = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: Partial<AppraisalCycle> & { id?: string }) => {
      const { data: ud } = await supabase.auth.getUser();
      const payload = { ...input, tenant_id: tenantId, created_by: ud.user?.id };
      if (input.id) {
        const { error } = await sb.from('appraisal_cycles').update(payload).eq('id', input.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('appraisal_cycles').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appraisal_cycles'] }); toast({ title: 'Cycle saved' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useAppraisals = (filters?: { cycleId?: string; employeeId?: string; managerId?: string }) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['appraisals', tenantId, filters], enabled: !!tenantId,
    queryFn: async () => {
      let q = sb.from('appraisals').select('*').eq('tenant_id', tenantId);
      if (filters?.cycleId) q = q.eq('cycle_id', filters.cycleId);
      if (filters?.employeeId) q = q.eq('employee_user_id', filters.employeeId);
      if (filters?.managerId) q = q.eq('manager_user_id', filters.managerId);
      const { data, error } = await q.order('updated_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Appraisal[];
    },
  });
};

export const useAppraisal = (id: string | undefined) =>
  useQuery({
    queryKey: ['appraisal', id], enabled: !!id,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisals').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data as Appraisal | null;
    },
  });

export const useAppraisalResponses = (appraisalId: string | undefined) =>
  useQuery({
    queryKey: ['appraisal_responses', appraisalId], enabled: !!appraisalId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_responses').select('*').eq('appraisal_id', appraisalId);
      if (error) throw error;
      return (data || []) as AppraisalResponse[];
    },
  });

export const useAppraisalGoals = (appraisalId: string | undefined) =>
  useQuery({
    queryKey: ['appraisal_goals', appraisalId], enabled: !!appraisalId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_goals').select('*')
        .eq('appraisal_id', appraisalId).order('sort_order');
      if (error) throw error;
      return (data || []) as AppraisalGoal[];
    },
  });

export const useUpsertAppraisal = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: Partial<Appraisal> & { id?: string }) => {
      const { data: ud } = await supabase.auth.getUser();
      const payload: any = { ...input, tenant_id: tenantId };
      if (!input.id) payload.created_by = ud.user?.id;
      let result;
      if (input.id) {
        const { data, error } = await sb.from('appraisals').update(payload).eq('id', input.id).select('id').maybeSingle();
        if (error) throw error; result = data;
      } else {
        const { data, error } = await sb.from('appraisals').insert(payload).select('id').maybeSingle();
        if (error) throw error; result = data;
      }
      return result?.id as string;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['appraisals'] });
      qc.invalidateQueries({ queryKey: ['appraisal', id] });
      toast({ title: 'Saved' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useSaveResponse = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (input: Partial<AppraisalResponse> & { appraisal_id: string; section_key: string; item_key: string }) => {
      const payload = { ...input, tenant_id: tenantId };
      const { error } = await sb.from('appraisal_responses').upsert(payload, {
        onConflict: 'appraisal_id,section_key,item_key',
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['appraisal_responses', vars.appraisal_id] }),
  });
};

export const useSaveGoal = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (input: Partial<AppraisalGoal> & { appraisal_id: string }) => {
      const payload: any = { ...input, tenant_id: tenantId };
      if (input.id) {
        const { error } = await sb.from('appraisal_goals').update(payload).eq('id', input.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('appraisal_goals').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['appraisal_goals', vars.appraisal_id] }),
  });
};

export const useDeleteGoal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; appraisal_id: string }) => {
      const { error } = await sb.from('appraisal_goals').delete().eq('id', args.id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['appraisal_goals', vars.appraisal_id] }),
  });
};

/** Compute weighted scores from responses for a side (self|manager). */
export const computeSideScore = (
  responses: AppraisalResponse[],
  side: 'self' | 'manager',
): number => {
  // Average rating across all rated items, scaled 0-100
  const ratings = responses
    .map((r) => (side === 'self' ? r.self_rating : r.manager_rating))
    .filter((v): v is number => v != null && v > 0);
  if (ratings.length === 0) return 0;
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return Math.round(ratingToScore(avg) * 100) / 100;
};

export const computeFinal = (a: Pick<Appraisal,
  'self_score' | 'manager_score' | 'dept_head_score' | 'hr_score' | 'attendance_score' | 'learning_score'>) => {
  const w = SCORE_WEIGHTS;
  const n = (v: number | null | undefined) => Number(v ?? 0);
  return Math.round(((
    n(a.self_score) * w.self +
    n(a.manager_score) * w.manager +
    n(a.dept_head_score) * w.dept_head +
    n(a.hr_score) * w.hr +
    n(a.attendance_score) * w.attendance +
    n(a.learning_score) * w.learning
  )) * 100) / 100;
};

export const logActivity = async (
  tenantId: string | null, appraisalId: string,
  action: string, fromStatus?: string | null, toStatus?: string | null, notes?: string,
) => {
  if (!tenantId) return;
  const { data: ud } = await supabase.auth.getUser();
  await sb.from('appraisal_activity_log').insert({
    tenant_id: tenantId, appraisal_id: appraisalId,
    actor_id: ud.user?.id, action,
    from_status: fromStatus ?? null, to_status: toStatus ?? null, notes: notes ?? null,
  });
};

// ---------- Signatures ----------
export interface AppraisalSignature {
  id: string; appraisal_id: string; signer_user_id: string;
  signer_name: string | null; role: string;
  signature_data_url: string; signed_at: string; notes: string | null;
}

export const useAppraisalSignatures = (appraisalId: string | undefined) =>
  useQuery({
    queryKey: ['appraisal_signatures', appraisalId], enabled: !!appraisalId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_signatures').select('*')
        .eq('appraisal_id', appraisalId).order('signed_at');
      if (error) throw error;
      return (data || []) as AppraisalSignature[];
    },
  });

export const useAddSignature = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: { appraisal_id: string; role: string; signature_data_url: string; signer_name?: string }) => {
      const { data: ud } = await supabase.auth.getUser();
      const { error } = await sb.from('appraisal_signatures').insert({
        tenant_id: tenantId, appraisal_id: input.appraisal_id,
        signer_user_id: ud.user?.id, signer_name: input.signer_name || ud.user?.email,
        role: input.role, signature_data_url: input.signature_data_url,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['appraisal_signatures', vars.appraisal_id] });
      toast({ title: 'Signature captured' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

// ---------- Notifications (in-app) ----------
export const notifyAppraisal = async (
  tenantId: string | null,
  userId: string | null | undefined,
  title: string,
  message: string,
  appraisalId: string,
) => {
  if (!tenantId || !userId) return;
  await sb.from('notifications').insert({
    tenant_id: tenantId, user_id: userId,
    notification_type: 'hr_update', title, message,
    related_entity_type: 'appraisal', related_entity_id: appraisalId,
    module_source: 'performance_appraisal', priority: 'normal',
  });
};

// ---------- PIP creation hook ----------
export const useCreatePipFromAppraisal = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: { employee_user_id: string; trigger_reason: string; improvement_goals: string; duration_days?: number }) => {
      const { data: ud } = await supabase.auth.getUser();
      const start = new Date();
      const days = input.duration_days || 60;
      const end = new Date(start.getTime() + days * 86400000);
      const { error } = await sb.from('pip_records').insert({
        tenant_id: tenantId, user_id: input.employee_user_id,
        start_date: start.toISOString().slice(0, 10),
        end_date: end.toISOString().slice(0, 10),
        duration_days: days, status: 'active',
        trigger_reason: input.trigger_reason,
        improvement_goals: input.improvement_goals,
        approved_by: ud.user?.id, approved_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pip_records'] }); toast({ title: 'PIP created' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

