import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface OnboardingDocument {
  id: string;
  tenant_id: string;
  candidate_id: string;
  employee_id: string | null;
  document_type: string;
  document_name: string;
  file_url: string | null;
  is_verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export const DOCUMENT_TYPES = [
  { value: 'id_proof', label: 'ID Proof (Aadhaar/PAN/Passport)' },
  { value: 'address_proof', label: 'Address Proof' },
  { value: 'education_cert', label: 'Education Certificates' },
  { value: 'experience_cert', label: 'Experience / Relieving Letter' },
  { value: 'bank_details', label: 'Bank Details / Cancelled Cheque' },
  { value: 'photo', label: 'Passport Size Photograph' },
  { value: 'other', label: 'Other Document' },
] as const;

export const useOnboardingDocuments = (candidateId?: string) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_onboarding_documents', tenantId, candidateId],
    queryFn: async () => {
      let q = supabase.from('hr_onboarding_documents').select('*').order('created_at');
      if (candidateId) q = q.eq('candidate_id', candidateId);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as OnboardingDocument[];
    },
    enabled: !!tenantId && !!candidateId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { error } = await supabase.from('hr_onboarding_documents').insert([{
        ...values,
        tenant_id: tenantId,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_onboarding_documents'] });
      toast({ title: 'Document added' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const verify = useMutation({
    mutationFn: async ({ id, verified }: { id: string; verified: boolean }) => {
      const { error } = await supabase.from('hr_onboarding_documents').update({
        is_verified: verified,
        verified_by: verified ? user?.id : null,
        verified_at: verified ? new Date().toISOString() : null,
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_onboarding_documents'] });
      toast({ title: 'Document verification updated' });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_onboarding_documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_onboarding_documents'] });
      toast({ title: 'Document removed' });
    },
  });

  return { ...query, create, verify, remove };
};
