import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export type ApplicationStatus =
  | 'applied'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'selected'
  | 'rejected'
  | 'hired';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'applied', 'under_review', 'shortlisted', 'interview', 'selected', 'hired', 'rejected',
];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  selected: 'Selected',
  hired: 'Hired',
  rejected: 'Rejected',
};

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  applied: 'bg-blue-100 text-blue-800 border-blue-200',
  under_review: 'bg-amber-100 text-amber-800 border-amber-200',
  shortlisted: 'bg-violet-100 text-violet-800 border-violet-200',
  interview: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  selected: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  hired: 'bg-green-100 text-green-800 border-green-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
};

export interface HRApplication {
  id: string;
  tenant_id: string;
  form_slug: string;
  full_name: string;
  email: string;
  phone: string;
  college: string | null;
  degree: string | null;
  role: string | null;
  role_id: string | null;
  status: ApplicationStatus;
  assigned_to: string | null;
  source: string | null;
  created_at: string;
  updated_at: string;
  ai_score: number | null;
  ai_band: string | null;
  ai_insights: string | null;
  ai_keywords_matched: string[] | null;
  resume_url?: string | null;
}

export interface HRApplicationAnswer {
  id: string;
  application_id: string;
  question_key: string;
  question_label: string | null;
  answer_text: string | null;
}

export interface HRApplicationAssessment {
  id: string;
  application_id: string;
  score: number | null;
  notes: string | null;
  evaluated_by: string | null;
  created_at: string;
}

export const useHRApplications = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['hr_applications', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_applications' as any)
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as HRApplication[];
    },
    enabled: !!tenantId,
  });
};

export const useHRApplicationAnswers = (applicationId?: string) => {
  return useQuery({
    queryKey: ['hr_application_answers', applicationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_answers' as any)
        .select('*')
        .eq('application_id', applicationId!)
        .order('created_at');
      if (error) throw error;
      return (data || []) as unknown as HRApplicationAnswer[];
    },
    enabled: !!applicationId,
  });
};

export const useHRApplicationAssessments = (applicationId?: string) => {
  return useQuery({
    queryKey: ['hr_application_assessments', applicationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_assessments' as any)
        .select('*')
        .eq('application_id', applicationId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as HRApplicationAssessment[];
    },
    enabled: !!applicationId,
  });
};

export const useUpdateApplication = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: { id: string; patch: Partial<HRApplication> }) => {
      const { error } = await supabase
        .from('hr_applications' as any)
        .update(vals.patch as any)
        .eq('id', vals.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_applications'] });
      toast({ title: 'Application updated' });
    },
    onError: (e: Error) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });
};

export const useAddAssessmentNote = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: { application_id: string; notes: string; score?: number | null }) => {
      const { error } = await supabase
        .from('hr_application_assessments' as any)
        .insert([{
          tenant_id: tenant?.id,
          application_id: vals.application_id,
          notes: vals.notes,
          score: vals.score ?? null,
          evaluated_by: user?.id,
        }] as any);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['hr_application_assessments', v.application_id] });
      toast({ title: 'Note added' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export interface HRApplicationSettings {
  id: string;
  tenant_id: string;
  form_slug: string;
  enabled: boolean;
  title: string | null;
  description: string | null;
  default_assignee: string | null;
  questions: Array<{ key: string; label: string; type?: string; required?: boolean; placeholder?: string }>;
  email_subject: string | null;
  email_body: string | null;
  // Branding
  company_name: string | null;
  tagline: string | null;
  logo_url: string | null;
  banner_url: string | null;
  primary_color: string | null;
  accent_color: string | null;
  font_family: string | null;
  hr_notification_email: string | null;
}

export const useApplicationSettings = (formSlug = 'internship') => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['hr_application_settings', tenantId, formSlug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_application_settings' as any)
        .select('*')
        .eq('tenant_id', tenantId!)
        .eq('form_slug', formSlug)
        .maybeSingle();
      if (error) throw error;
      return (data || null) as unknown as HRApplicationSettings | null;
    },
    enabled: !!tenantId,
  });
};

export const useUpsertApplicationSettings = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (vals: Partial<HRApplicationSettings> & { form_slug?: string }) => {
      const payload: any = {
        ...vals,
        tenant_id: tenant?.id,
        form_slug: vals.form_slug || 'internship',
      };
      const { error } = await supabase
        .from('hr_application_settings' as any)
        .upsert(payload, { onConflict: 'tenant_id,form_slug' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_application_settings'] });
      toast({ title: 'Settings saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });
};
