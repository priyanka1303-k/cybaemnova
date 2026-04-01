import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { fireNotificationEmail } from '@/lib/notificationEmail';

/** Notify HR admin and all HR-role users about a new job opening */
const notifyHRUsers = async (jobTitle: string, jobId: string, creatorId?: string) => {
  try {
    // Get all users with HR-related roles
    const { data: hrRoles } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .in('role', ['admin', 'tenant_admin', 'hr_executive']);

    const userIds = new Set<string>((hrRoles || []).map(r => r.user_id));
    if (creatorId) userIds.add(creatorId);

    if (userIds.size === 0) return;

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .in('id', [...userIds]);

    (profiles || []).forEach(profile => {
      if (profile.email) {
        fireNotificationEmail({
          event_type: 'job_opening_created',
          user_id: profile.id,
          user_email: profile.email,
          user_name: profile.full_name || undefined,
          title: 'New Job Opening Posted',
          message: `A new job opening "${jobTitle}" has been posted.`,
          module: 'hr',
          entity_id: jobId,
          entity_type: 'job_opening',
        });
      }
    });
  } catch (err) {
    console.error('HR notification failed:', err);
  }
};

/* ─── Status Constants ─── */
export const HR_STATUSES = [
  'job_opening_created', 'candidate_sourcing', 'application_received',
  'resume_screening', 'interview_scheduled', 'interview_completed',
  'technical_round', 'hr_round', 'candidate_selected',
  'offer_sent', 'offer_accepted', 'onboarding_in_progress',
  'onboarding_completed', 'rejected',
] as const;

export type HRStatus = typeof HR_STATUSES[number];

export const HR_STATUS_LABELS: Record<HRStatus, string> = {
  job_opening_created: 'Job Opening Created',
  candidate_sourcing: 'Candidate Sourcing',
  application_received: 'Application Received',
  resume_screening: 'Resume Screening',
  interview_scheduled: 'Interview Scheduled',
  interview_completed: 'Interview Completed',
  technical_round: 'Technical Round',
  hr_round: 'HR Round',
  candidate_selected: 'Candidate Selected',
  offer_sent: 'Offer Sent',
  offer_accepted: 'Offer Accepted',
  onboarding_in_progress: 'Onboarding Started',
  onboarding_completed: 'Onboarding Completed',
  rejected: 'Rejected',
};

export const HR_STATUS_COLORS: Record<HRStatus, string> = {
  job_opening_created: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  candidate_sourcing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  application_received: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300',
  resume_screening: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300',
  interview_scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  interview_completed: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  technical_round: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300',
  hr_round: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
  candidate_selected: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  offer_sent: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  offer_accepted: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  onboarding_in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  onboarding_completed: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export const CANDIDATE_SOURCES = [
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'naukri', label: 'Naukri' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website' },
  { value: 'agency', label: 'Recruitment Agency' },
  { value: 'direct', label: 'Direct Application' },
  { value: 'job_portal', label: 'Job Portal' },
] as const;

export const INTERVIEW_TYPES = [
  { value: 'screening', label: 'Screening' },
  { value: 'technical', label: 'Technical Round' },
  { value: 'hr', label: 'HR Round' },
  { value: 'managerial', label: 'Managerial' },
  { value: 'final', label: 'Final Round' },
] as const;

export const ONBOARDING_DEFAULT_TASKS = [
  'Document Submission',
  'Laptop Allocation',
  'Email ID Creation',
  'ID Card Issued',
  'Orientation Completed',
  'Bank Details Submitted',
  'Emergency Contact Added',
  'Policy Acknowledgement',
];

export const RECRUITMENT_WORKFLOW_TASKS = [
  { title: 'Candidate Sourcing', activity_type: 'general', priority: 'high', sla_hours: 72 },
  { title: 'Resume Screening', activity_type: 'general', priority: 'high', sla_hours: 48 },
  { title: 'Interview Scheduling', activity_type: 'schedule_interview', priority: 'high', sla_hours: 72 },
  { title: 'Interview Feedback Collection', activity_type: 'general', priority: 'medium', sla_hours: 24 },
  { title: 'Offer Preparation', activity_type: 'send_offer', priority: 'medium', sla_hours: 48 },
  { title: 'Onboarding Preparation', activity_type: 'onboarding', priority: 'medium', sla_hours: 96 },
] as const;

/* ─── Interfaces ─── */
export interface JobOpening {
  id: string;
  tenant_id: string;
  title: string;
  department: string | null;
  location: string | null;
  description: string | null;
  requirements: string | null;
  required_skills: string | null;
  positions_count: number;
  status: string;
  priority: string | null;
  salary_min: number | null;
  salary_max: number | null;
  experience_min: number | null;
  experience_max: number | null;
  hiring_manager_id: string | null;
  created_by: string | null;
  assigned_hr: string | null;
  client_id: string | null;
  client_name: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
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
  resume_url: string | null;
  interview_type: string | null;
  interviewer_id: string | null;
  rating: number | null;
  offer_letter_url: string | null;
  rejection_reason: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  job_opening?: { title: string; department: string | null };
}

export interface HRInterview {
  id: string;
  tenant_id: string;
  candidate_id: string;
  job_opening_id: string;
  interview_type: string;
  interview_date: string | null;
  interviewer_id: string | null;
  interviewer_name: string | null;
  status: string;
  feedback: string | null;
  rating: number | null;
  created_at: string;
  candidate?: { full_name: string };
  job_opening?: { title: string };
}

export interface HROnboardingTask {
  id: string;
  tenant_id: string;
  candidate_id: string;
  task_name: string;
  is_completed: boolean;
  completed_at: string | null;
  due_date: string | null;
}

export interface HREmployee {
  id: string;
  tenant_id: string;
  candidate_id: string | null;
  employee_code: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  department: string | null;
  designation: string | null;
  joining_date: string | null;
  salary: number | null;
  employment_status: string;
  exit_date: string | null;
  exit_reason: string | null;
  notice_period_days: number | null;
  exit_interview_done: boolean;
  final_settlement_done: boolean;
  created_at: string;
}

/* ─── Hooks ─── */
const useTenantId = () => {
  const { tenant } = useTenant();
  return tenant?.id;
};

export const useJobOpenings = () => {
  const tenantId = useTenantId();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  // Real-time sync for job openings and candidates
  useRealtimeSync([
    { table: 'job_openings', queryKeys: [['job_openings']] },
    { table: 'hr_candidates', queryKeys: [['hr_candidates']] },
    { table: 'hr_activities', queryKeys: [['hr_activities']] },
  ]);
  const query = useQuery({
    queryKey: ['job_openings', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase.from('job_openings').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as JobOpening[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { data, error } = await supabase.from('job_openings').insert([{ ...values, tenant_id: tenantId, created_by: user?.id }] as any).select('id').single();
      if (error) throw error;
      // Auto-create recruitment workflow tasks
      const tasks = RECRUITMENT_WORKFLOW_TASKS.map((t, i) => ({
        tenant_id: tenantId,
        created_by: user?.id,
        job_opening_id: data.id,
        title: `${t.title} — ${values.title || 'New Opening'}`,
        activity_type: t.activity_type,
        priority: t.priority,
        sla_hours: t.sla_hours,
        status: i === 0 ? 'in_progress' : 'pending',
        description: `Auto-generated recruitment task for job opening: ${values.title || 'New Opening'}`,
      }));
      await supabase.from('hr_activities').insert(tasks as any);
      return { id: data.id, title: values.title || 'New Opening' };
    },
    onSuccess: (result: { id: string; title: string }) => {
      qc.invalidateQueries({ queryKey: ['job_openings'] });
      qc.invalidateQueries({ queryKey: ['hr_activities'] });
      toast({ title: 'Job opening created with recruitment tasks' });

      // Notify HR admin and all HR users
      notifyHRUsers(result.title, result.id, user?.id);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('job_openings').update({ ...values, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['job_openings'] }); toast({ title: 'Updated' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};

export const useHRCandidates = (jobOpeningId?: string) => {
  const tenantId = useTenantId();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_candidates', tenantId, jobOpeningId],
    queryFn: async () => {
      let q = supabase.from('hr_candidates').select('*, job_opening:job_openings(title, department)').order('created_at', { ascending: false });
      if (jobOpeningId) q = q.eq('job_opening_id', jobOpeningId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as HRCandidate[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { error } = await supabase.from('hr_candidates').insert([{ ...values, tenant_id: tenantId, created_by: user?.id }] as any);
      if (error) throw error;
    },
    onSuccess: (_d: any, variables: Record<string, any>) => {
      qc.invalidateQueries({ queryKey: ['hr_candidates'] });
      toast({ title: 'Candidate added' });
      notifyHRUsers(variables.full_name || 'New Candidate', variables.job_opening_id || '', user?.id);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('hr_candidates').update({ ...values, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidates'] });
      toast({ title: 'Candidate updated' });
      notifyHRUsers('Candidate status updated', '', user?.id);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};

export const useHRInterviews = (candidateId?: string) => {
  const tenantId = useTenantId();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_interviews', tenantId, candidateId],
    queryFn: async () => {
      let q = supabase.from('hr_interviews').select('*, candidate:hr_candidates(full_name), job_opening:job_openings(title)').order('interview_date', { ascending: true });
      if (candidateId) q = q.eq('candidate_id', candidateId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as HRInterview[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { error } = await supabase.from('hr_interviews').insert([{ ...values, tenant_id: tenantId, created_by: user?.id }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_interviews'] });
      toast({ title: 'Interview scheduled' });
      notifyHRUsers('Interview Scheduled', '', user?.id);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('hr_interviews').update({ ...values, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_interviews'] }); toast({ title: 'Interview updated' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};

export const useHROnboarding = (candidateId?: string) => {
  const tenantId = useTenantId();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_onboarding', tenantId, candidateId],
    queryFn: async () => {
      const { data, error } = await supabase.from('hr_onboarding_tasks').select('*').eq('candidate_id', candidateId!).order('created_at');
      if (error) throw error;
      return (data || []) as unknown as HROnboardingTask[];
    },
    enabled: !!tenantId && !!candidateId,
  });

  const createDefaults = useMutation({
    mutationFn: async (candId: string) => {
      const tasks = ONBOARDING_DEFAULT_TASKS.map(t => ({ tenant_id: tenantId, candidate_id: candId, task_name: t }));
      const { error } = await supabase.from('hr_onboarding_tasks').insert(tasks as any);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_onboarding'] }); toast({ title: 'Onboarding checklist created' }); },
  });

  const toggleTask = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const { error } = await supabase.from('hr_onboarding_tasks').update({
        is_completed: completed,
        completed_at: completed ? new Date().toISOString() : null,
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hr_onboarding'] }),
  });

  return { ...query, createDefaults, toggleTask };
};

export const useHREmployees = () => {
  const tenantId = useTenantId();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_employees', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase.from('hr_employees').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as HREmployee[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { error } = await supabase.from('hr_employees').insert([{ ...values, tenant_id: tenantId, created_by: user?.id }] as any);
      if (error) throw error;
    },
    onSuccess: (_d: any, variables: Record<string, any>) => {
      qc.invalidateQueries({ queryKey: ['hr_employees'] });
      toast({ title: 'Employee record created' });
      notifyHRUsers(variables.full_name || 'New Employee', '', user?.id);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('hr_employees').update({ ...values, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_employees'] }); toast({ title: 'Employee updated' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update };
};
