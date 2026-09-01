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

Further to the discussion you had with us, we are pleased to offer you the position of {{job_title}} at our {{location}} office.

Your Annual Cost to Company (CTC) will be {{salary_ctc}} Only per annum, payable in accordance with the Company's salary structure.

You will be on probation for a period of six (6) months from your date of joining. During this period, your performance, conduct, and suitability for the role will be evaluated. Upon successful completion of the probation period, your employment will be confirmed in writing, subject to satisfactory performance.
This offer of employment is valid until {{joining_date}}. You are required to join the Company on {{joining_date}} as a {{job_title}}.

A detailed Appointment Letter outlining the terms and conditions of your employment will be issued within 7 working days from your date of joining.

We are excited to welcome you to Cybaem Tech and look forward to your valuable contribution and a long-term professional association with the organization.

1)Aadhar Card.
2)PAN Card.
3)All Educational Certificates.
4)Present residential Address Proof (Light bill for own house and rent agreement for rented house).
5) Appointment Letter of previous organization.
6) Reliving Letter of previous organization.
7) Last 3 salary slips.
8) 2 Passport size photo.

We welcome you to Cybaem Tech family and look forward for a long term and mutually beneficial association`;

export const PAID_INTERNSHIP_TEMPLATE = DEFAULT_OFFER_TEMPLATE;
export const UNPAID_INTERNSHIP_TEMPLATE = DEFAULT_OFFER_TEMPLATE;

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
    return result.replace(/₹+/g, '₹');
  };

  return { ...query, create, update, fillTemplate };
};
