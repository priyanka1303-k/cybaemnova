import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';

const sb: any = supabase;

// ---------- 360 Feedback ----------
export interface Feedback360 {
  id: string; tenant_id: string; appraisal_id: string;
  reviewer_id: string; reviewer_relationship: 'peer' | 'subordinate' | 'cross_functional' | 'external';
  is_anonymous: boolean; ratings: Record<string, number>;
  strengths: string | null; improvements: string | null;
  overall_score: number | null; status: 'pending' | 'submitted';
  submitted_at: string | null; created_at: string; updated_at: string;
}

export const use360Feedback = (appraisalId: string | undefined) =>
  useQuery({
    queryKey: ['appraisal_360', appraisalId], enabled: !!appraisalId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_360_feedback')
        .select('*').eq('appraisal_id', appraisalId).order('created_at');
      if (error) throw error;
      return (data || []) as Feedback360[];
    },
  });

export const useUpsert360Feedback = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: Partial<Feedback360> & { appraisal_id: string; reviewer_relationship: Feedback360['reviewer_relationship'] }) => {
      const { data: ud } = await supabase.auth.getUser();
      const payload: any = { ...input, tenant_id: tenantId, reviewer_id: ud.user?.id };
      const { error } = await sb.from('appraisal_360_feedback').upsert(payload, { onConflict: 'appraisal_id,reviewer_id' });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['appraisal_360', vars.appraisal_id] });
      toast({ title: 'Feedback saved' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

// ---------- AI Summary ----------
export interface AiSummary {
  id: string; tenant_id: string; appraisal_id: string;
  summary: string | null;
  strengths: string[]; improvement_areas: string[]; training_recommendations: string[];
  promotion_readiness: string | null; risk_flags: string[];
  model: string | null; generated_by: string | null;
  created_at: string; updated_at: string;
}

export const useAiSummary = (appraisalId: string | undefined) =>
  useQuery({
    queryKey: ['appraisal_ai_summary', appraisalId], enabled: !!appraisalId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_ai_summaries')
        .select('*').eq('appraisal_id', appraisalId).maybeSingle();
      if (error) throw error;
      return data as AiSummary | null;
    },
  });

export const useGenerateAiSummary = () => {
  const qc = useQueryClient(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (appraisalId: string) => {
      const { data, error } = await supabase.functions.invoke('appraisal-ai-summary', {
        body: { appraisalId },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data;
    },
    onSuccess: (_d, appraisalId) => {
      qc.invalidateQueries({ queryKey: ['appraisal_ai_summary', appraisalId] });
      toast({ title: 'AI summary generated' });
    },
    onError: (e: Error) => toast({ title: 'AI generation failed', description: e.message, variant: 'destructive' }),
  });
};

// ---------- Succession Plans ----------
export interface SuccessionPlan {
  id: string; tenant_id: string; employee_id: string;
  position_title: string;
  readiness_level: 'ready_now' | 'ready_1yr' | 'ready_2yr' | 'developing' | 'not_suitable';
  performance_score: number | null; potential_score: number | null;
  successor_for: string | null; development_actions: string | null; notes: string | null;
  reviewed_by: string | null; reviewed_at: string | null;
  created_at: string; updated_at: string;
}

export const useSuccessionPlans = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['succession_plans', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await sb.from('appraisal_succession_plans')
        .select('*').eq('tenant_id', tenantId).order('updated_at', { ascending: false });
      if (error) throw error;
      return (data || []) as SuccessionPlan[];
    },
  });
};

export const useUpsertSuccessionPlan = () => {
  const qc = useQueryClient(); const { tenantId } = useTenantFilter(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: Partial<SuccessionPlan> & { id?: string; employee_id: string; position_title: string }) => {
      const { data: ud } = await supabase.auth.getUser();
      const payload: any = { ...input, tenant_id: tenantId, reviewed_by: ud.user?.id, reviewed_at: new Date().toISOString() };
      if (input.id) {
        const { error } = await sb.from('appraisal_succession_plans').update(payload).eq('id', input.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('appraisal_succession_plans').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['succession_plans'] }); toast({ title: 'Saved' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useDeleteSuccessionPlan = () => {
  const qc = useQueryClient(); const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('appraisal_succession_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['succession_plans'] }); toast({ title: 'Deleted' }); },
  });
};
