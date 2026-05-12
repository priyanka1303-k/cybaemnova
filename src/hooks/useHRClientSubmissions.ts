import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export type ClientSubmissionStatus =
  | 'submitted' | 'under_review' | 'shortlisted' | 'interview_scheduled'
  | 'rejected' | 'selected' | 'on_hold';

export const CLIENT_SUBMISSION_STATUSES: { value: ClientSubmissionStatus; label: string; color: string }[] = [
  { value: 'submitted', label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  { value: 'under_review', label: 'Under Review', color: 'bg-amber-100 text-amber-800' },
  { value: 'shortlisted', label: 'Shortlisted', color: 'bg-violet-100 text-violet-800' },
  { value: 'interview_scheduled', label: 'Interview', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'on_hold', label: 'On Hold', color: 'bg-slate-100 text-slate-700' },
  { value: 'selected', label: 'Selected', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'rejected', label: 'Rejected', color: 'bg-red-100 text-red-800' },
];

export interface ClientSubmission {
  id: string;
  tenant_id: string;
  candidate_id: string;
  application_id: string | null;
  job_opening_id: string | null;
  client_id: string | null;
  client_name: string;
  recruiter_id: string | null;
  submission_date: string;
  status: ClientSubmissionStatus;
  feedback: string | null;
  remarks: string | null;
  rounds_completed: number;
  selection_status: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useClientSubmissions = (candidateId?: string) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_client_submissions', tenantId, candidateId],
    queryFn: async () => {
      let q = supabase
        .from('hr_client_submissions' as any)
        .select('*')
        .order('submission_date', { ascending: false });
      if (candidateId) q = q.eq('candidate_id', candidateId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as ClientSubmission[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (vals: Partial<ClientSubmission>) => {
      const { error } = await supabase.from('hr_client_submissions' as any).insert([{
        ...vals,
        tenant_id: tenantId,
        created_by: user?.id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_client_submissions'] });
      toast({ title: 'Submitted to client' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...vals }: Partial<ClientSubmission> & { id: string }) => {
      const { error } = await supabase
        .from('hr_client_submissions' as any)
        .update(vals as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_client_submissions'] });
      toast({ title: 'Submission updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_client_submissions' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_client_submissions'] });
      toast({ title: 'Submission removed' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update, remove };
};
