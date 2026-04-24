import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface OfferTemplate {
  id: string;
  tenant_id: string;
  template_name: string;
  template_content: string;
  is_default: boolean;
  created_at: string;
}

export interface OfferLetter {
  id: string;
  tenant_id: string;
  candidate_id: string;
  job_opening_id: string | null;
  template_id: string | null;
  candidate_name: string;
  job_title: string;
  department: string | null;
  salary_ctc: number | null;
  joining_date: string | null;
  location: string | null;
  reporting_manager: string | null;
  letter_content: string | null;
  letter_pdf_url: string | null;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  sent_at: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  candidate?: { full_name: string };
  job_opening?: { title: string };
}

export const DEFAULT_OFFER_TEMPLATE = `Dear {{candidate_name}},

We are pleased to offer you the position of {{job_title}} in the {{department}} department at our organization.

Details of your offer:
• Position: {{job_title}}
• Department: {{department}}
• CTC: ₹{{salary_ctc}}
• Joining Date: {{joining_date}}
• Location: {{location}}
• Reporting Manager: {{reporting_manager}}

We are confident that your skills and experience will be a valuable asset to our team. Please confirm your acceptance of this offer by the mentioned joining date.

We look forward to welcoming you aboard!

Best regards,
HR Department`;

export const PAID_INTERNSHIP_TEMPLATE = `Dear {{candidate_name}},

We are pleased to offer you a paid internship opportunity as {{job_title}} in the {{department}} department at {{company_name}}.

Internship details:
• Role: {{job_title}}
• Department: {{department}}
• Stipend / Compensation: ₹{{salary_ctc}}
• Start Date: {{joining_date}}
• Location: {{location}}
• Reporting Manager / Mentor: {{reporting_manager}}

During the internship, you will work on assigned projects, follow company policies, and maintain confidentiality of all business information. This internship does not guarantee permanent employment unless confirmed separately in writing.

We look forward to supporting your learning journey with us.

Best regards,
HR Department`;

export const UNPAID_INTERNSHIP_TEMPLATE = `Dear {{candidate_name}},

We are pleased to offer you an unpaid internship opportunity as {{job_title}} in the {{department}} department at {{company_name}}.

Internship details:
• Role: {{job_title}}
• Department: {{department}}
• Start Date: {{joining_date}}
• Location: {{location}}
• Reporting Manager / Mentor: {{reporting_manager}}

This internship is designed for learning, exposure, and practical experience. No stipend or salary will be payable for this internship unless confirmed separately in writing. You are expected to follow company policies and maintain confidentiality throughout the internship period.

We look forward to welcoming you as an intern.

Best regards,
HR Department`;

export const OFFER_STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  expired: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const useOfferTemplates = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_offer_templates', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase.from('hr_offer_templates').select('*').order('created_at');
      if (error) throw error;
      return (data || []) as unknown as OfferTemplate[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: { template_name: string; template_content: string; is_default?: boolean }) => {
      const { error } = await supabase.from('hr_offer_templates').insert([{
        ...values,
        tenant_id: tenantId,
        created_by: user?.id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_offer_templates'] });
      toast({ title: 'Template saved' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('hr_offer_templates').update({
        ...values, updated_at: new Date().toISOString(),
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_offer_templates'] });
      toast({ title: 'Template updated' });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_offer_templates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_offer_templates'] });
      toast({ title: 'Template deleted' });
    },
  });

  return { ...query, create, update, remove };
};

export const useOfferLetters = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_offer_letters', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_offer_letters')
        .select('*, candidate:hr_candidates(full_name), job_opening:job_openings(title)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as OfferLetter[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { data, error } = await supabase.from('hr_offer_letters').insert([{
        ...values,
        tenant_id: tenantId,
        created_by: user?.id,
      }] as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_offer_letters'] });
      toast({ title: 'Offer letter created' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from('hr_offer_letters').update({
        ...values, updated_at: new Date().toISOString(),
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_offer_letters'] });
      toast({ title: 'Offer letter updated' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const fillTemplate = (template: string, values: Record<string, string>) => {
    let result = template;
    Object.entries(values).forEach(([key, val]) => {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val || '');
    });
    return result;
  };

  return { ...query, create, update, fillTemplate };
};
