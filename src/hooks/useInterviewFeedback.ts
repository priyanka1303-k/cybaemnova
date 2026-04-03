import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface InterviewFeedback {
  id: string;
  tenant_id: string;
  candidate_id: string;
  interview_id: string | null;
  job_opening_id: string | null;
  interviewer_id: string | null;
  interviewer_name: string;
  round_type: string;
  interview_date: string | null;
  technical_skills: number | null;
  communication: number | null;
  problem_solving: number | null;
  culture_fit: number | null;
  overall_rating: number | null;
  strengths: string | null;
  weaknesses: string | null;
  comments: string | null;
  recommendation: 'strong_hire' | 'hire' | 'hold' | 'reject';
  created_at: string;
  updated_at: string;
  candidate?: { full_name: string };
  job_opening?: { title: string };
}

export const ROUND_TYPES = [
  { value: 'screening', label: 'Screening' },
  { value: 'technical', label: 'Technical Round' },
  { value: 'hr', label: 'HR Round' },
  { value: 'final', label: 'Final Round' },
] as const;

export const RECOMMENDATIONS = [
  { value: 'strong_hire', label: 'Strong Hire', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
  { value: 'hire', label: 'Hire', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
  { value: 'hold', label: 'Hold', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  { value: 'reject', label: 'Reject', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
] as const;

export const useInterviewFeedback = (candidateId?: string) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_interview_feedback', tenantId, candidateId],
    queryFn: async () => {
      let q = supabase
        .from('hr_interview_feedback')
        .select('*, candidate:hr_candidates(full_name), job_opening:job_openings(title)')
        .order('created_at', { ascending: false });
      if (candidateId) q = q.eq('candidate_id', candidateId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as InterviewFeedback[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const scores = [values.technical_skills, values.communication, values.problem_solving, values.culture_fit].filter(Boolean);
      const overall = scores.length ? +(scores.reduce((a: number, b: number) => a + b, 0) / scores.length).toFixed(2) : null;
      const { error } = await supabase.from('hr_interview_feedback').insert([{
        ...values,
        tenant_id: tenantId,
        interviewer_id: user?.id,
        overall_rating: overall,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_interview_feedback'] });
      toast({ title: 'Feedback submitted successfully' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const scores = [values.technical_skills, values.communication, values.problem_solving, values.culture_fit].filter(Boolean);
      const overall = scores.length ? +(scores.reduce((a: number, b: number) => a + b, 0) / scores.length).toFixed(2) : null;
      const { error } = await supabase.from('hr_interview_feedback').update({
        ...values,
        overall_rating: overall,
        updated_at: new Date().toISOString(),
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_interview_feedback'] });
      toast({ title: 'Feedback updated' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_interview_feedback').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_interview_feedback'] });
      toast({ title: 'Feedback deleted' });
    },
  });

  // Compute aggregate scores for a candidate
  const aggregateScores = (feedbacks: InterviewFeedback[]) => {
    if (!feedbacks.length) return null;
    const avg = (key: keyof InterviewFeedback) => {
      const vals = feedbacks.map(f => f[key] as number).filter(Boolean);
      return vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null;
    };
    const recommendations = feedbacks.map(f => f.recommendation);
    const strongHires = recommendations.filter(r => r === 'strong_hire').length;
    const hires = recommendations.filter(r => r === 'hire').length;
    const holds = recommendations.filter(r => r === 'hold').length;
    const rejects = recommendations.filter(r => r === 'reject').length;

    let autoDecision: string = 'hold';
    if (rejects > feedbacks.length / 2) autoDecision = 'reject';
    else if ((strongHires + hires) > feedbacks.length / 2) autoDecision = 'hire';

    return {
      technical_skills: avg('technical_skills'),
      communication: avg('communication'),
      problem_solving: avg('problem_solving'),
      culture_fit: avg('culture_fit'),
      overall: avg('overall_rating'),
      totalRounds: feedbacks.length,
      autoDecision,
      strongHires,
      hires,
      holds,
      rejects,
    };
  };

  return { ...query, create, update, remove, aggregateScores };
};
