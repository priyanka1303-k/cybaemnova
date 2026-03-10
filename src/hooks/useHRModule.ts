import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export const HR_STATUSES = [
  'job_opening_created',
  'candidate_sourcing',
  'application_received',
  'interview_scheduled',
  'interview_completed',
  'candidate_selected',
  'offer_sent',
  'offer_accepted',
  'onboarding_in_progress',
  'onboarding_completed',
] as const;

export type HRStatus = typeof HR_STATUSES[number];

export const HR_STATUS_LABELS: Record<HRStatus, string> = {
  job_opening_created: 'Job Opening Created',
  candidate_sourcing: 'Candidate Sourcing',
  application_received: 'Application Received',
  interview_scheduled: 'Interview Scheduled',
  interview_completed: 'Interview Completed',
  candidate_selected: 'Candidate Selected',
  offer_sent: 'Offer Sent',
  offer_accepted: 'Offer Accepted',
  onboarding_in_progress: 'Onboarding In Progress',
  onboarding_completed: 'Onboarding Completed',
};

export const HR_STATUS_COLORS: Record<HRStatus, string> = {
  job_opening_created: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  candidate_sourcing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  application_received: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300',
  interview_scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  interview_completed: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  candidate_selected: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  offer_sent: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  offer_accepted: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  onboarding_in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  onboarding_completed: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
};

export interface JobOpening {
  id: string;
  tenant_id: string;
  title: string;
  department: string | null;
  location: string | null;
  description: string | null;
  requirements: string | null;
  positions_count: number;
  status: string;
  priority: string | null;
  created_by: string | null;
  assigned_hr: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  creator?: { full_name: string };
  hr_user?: { full_name: string };
}

export interface HRCandidate {
  id: string;
  tenant_id: string;
  job_opening_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  present_company: string | null;
  present_role: string | null;
  experience_years: number | null;
  expected_salary: number | null;
  source: string | null;
  recruitment_status: HRStatus;
  interview_date: string | null;
  interview_notes: string | null;
  offer_amount: number | null;
  offer_date: string | null;
  joining_date: string | null;
  remarks: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  job_opening?: { title: string; department: string | null };
}

export const useJobOpenings = () => {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['job_openings', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('job_openings')
        .select('*, creator:profiles!job_openings_created_by_fkey(full_name), hr_user:profiles!job_openings_assigned_hr_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as JobOpening[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Partial<JobOpening>) => {
      const { error } = await supabase.from('job_openings').insert([{
        ...values,
        tenant_id: tenantId,
        created_by: user?.id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['job_openings'] });
      toast({ title: 'Job opening created' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: Partial<JobOpening> & { id: string }) => {
      const { error } = await supabase.from('job_openings').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['job_openings'] });
      toast({ title: 'Job opening updated' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};

export const useHRCandidates = (jobOpeningId?: string) => {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_candidates', tenantId, jobOpeningId],
    queryFn: async () => {
      let q = supabase
        .from('hr_candidates')
        .select('*, job_opening:job_openings(title, department)')
        .order('created_at', { ascending: false });
      if (jobOpeningId) q = q.eq('job_opening_id', jobOpeningId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as HRCandidate[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Partial<HRCandidate>) => {
      const { error } = await supabase.from('hr_candidates').insert([{
        ...values,
        tenant_id: tenantId,
        created_by: user?.id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidates'] });
      toast({ title: 'Candidate added' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: Partial<HRCandidate> & { id: string }) => {
      const { error } = await supabase.from('hr_candidates').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidates'] });
      toast({ title: 'Candidate updated' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};
