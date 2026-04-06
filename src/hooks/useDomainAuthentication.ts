import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface DomainAuth {
  id: string;
  tenant_id: string;
  domain_name: string;
  spf_record: string;
  spf_host: string;
  spf_verified: boolean;
  dkim_selector: string;
  dkim_public_key: string | null;
  dkim_record: string | null;
  dkim_host: string | null;
  dkim_verified: boolean;
  dmarc_record: string | null;
  dmarc_host: string;
  dmarc_verified: boolean;
  verification_status: string;
  last_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export const useDomainAuthentication = () => {
  const queryClient = useQueryClient();
  const [verifying, setVerifying] = useState<string | null>(null);

  const { data: domains = [], isLoading } = useQuery({
    queryKey: ['domain-authentications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('domain_authentications')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as DomainAuth[];
    },
  });

  const addDomain = useMutation({
    mutationFn: async (domainName: string) => {
      const cleanDomain = domainName.trim().toLowerCase();
      const dmarcRecord = `v=DMARC1; p=none; rua=mailto:admin@${cleanDomain}`;
      const dkimRecord = `v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC...`;
      const dkimHost = `crm._domainkey`;

      const { data, error } = await supabase
        .from('domain_authentications')
        .insert({
          tenant_id: 'default',
          domain_name: cleanDomain,
          spf_record: 'v=spf1 include:_spf.lovable.app ~all',
          spf_host: '@',
          dkim_selector: 'crm',
          dkim_record: dkimRecord,
          dkim_host: dkimHost,
          dkim_public_key: 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC...',
          dmarc_record: dmarcRecord,
          dmarc_host: '_dmarc',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-authentications'] });
      toast.success('Domain added! Configure the DNS records shown below.');
    },
    onError: (err: any) => {
      if (err?.message?.includes('duplicate')) {
        toast.error('This domain is already configured.');
      } else {
        toast.error('Failed to add domain.');
      }
    },
  });

  const verifyDomain = async (domainId: string) => {
    setVerifying(domainId);
    try {
      const { data, error } = await supabase.functions.invoke('verify-domain-dns', {
        body: { domain_id: domainId },
      });
      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['domain-authentications'] });

      if (data.status === 'verified') {
        toast.success('All DNS records verified successfully!');
      } else if (data.status === 'partial') {
        toast.warning('Some DNS records are still missing. Check the status below.');
      } else {
        toast.error('DNS verification failed. Please check your DNS records.');
      }
      return data;
    } catch (err) {
      toast.error('Failed to verify DNS records.');
      return null;
    } finally {
      setVerifying(null);
    }
  };

  const deleteDomain = useMutation({
    mutationFn: async (domainId: string) => {
      const { error } = await supabase
        .from('domain_authentications')
        .delete()
        .eq('id', domainId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domain-authentications'] });
      toast.success('Domain removed.');
    },
    onError: () => toast.error('Failed to remove domain.'),
  });

  return { domains, isLoading, addDomain, verifyDomain, verifying, deleteDomain };
};
