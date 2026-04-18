import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export interface AgreementShareLink {
  id: string;
  agreement_id: string;
  share_token: string;
  recipient_email: string | null;
  recipient_name: string | null;
  allow_signing: boolean;
  expires_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AgreementParty {
  id: string;
  agreement_id: string;
  party_name: string;
  legal_name: string | null;
  email: string | null;
  role: string;
  designation: string | null;
  signing_order: number | null;
  signed: boolean;
  signed_at: string | null;
  signature_data: string | null;
  signature_method: string | null;
}

const generateToken = () => {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 32);
};

export const useAgreementSharing = (agreementId: string | undefined) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  const sharesQuery = useQuery({
    queryKey: ['agreement-shares', agreementId],
    queryFn: async () => {
      if (!agreementId) return [];
      const { data, error } = await (supabase as any)
        .from('agreement_share_links')
        .select('*')
        .eq('agreement_id', agreementId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as AgreementShareLink[];
    },
    enabled: !!agreementId,
  });

  const createShareLink = useMutation({
    mutationFn: async (input: {
      recipient_email?: string;
      recipient_name?: string;
      allow_signing?: boolean;
      expires_in_days?: number;
    }) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      const token = generateToken();
      const expires_at = input.expires_in_days
        ? new Date(Date.now() + input.expires_in_days * 86400000).toISOString()
        : null;
      const { data, error } = await (supabase as any)
        .from('agreement_share_links')
        .insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          share_token: token,
          recipient_email: input.recipient_email || null,
          recipient_name: input.recipient_name || null,
          allow_signing: input.allow_signing ?? true,
          expires_at,
          is_active: true,
          created_by: user?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      // Log activity + bump status to 'sent'
      await (supabase as any).from('agreement_activity').insert({
        tenant_id: tenantId,
        agreement_id: agreementId,
        activity_type: 'shared',
        actor_id: user?.id ?? null,
        description: `Shared with ${input.recipient_email || 'public link'}`,
      });
      await (supabase as any)
        .from('agreements')
        .update({ status: 'sent' })
        .eq('id', agreementId)
        .in('status', ['draft']);

      return data as AgreementShareLink;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-shares', agreementId] });
      queryClient.invalidateQueries({ queryKey: ['agreement', agreementId] });
      toast({ title: 'Share link created' });
    },
    onError: (e: any) => {
      toast({ title: 'Failed to create link', description: e.message, variant: 'destructive' });
    },
  });

  const revokeShareLink = useMutation({
    mutationFn: async (linkId: string) => {
      const { error } = await (supabase as any)
        .from('agreement_share_links')
        .update({ is_active: false })
        .eq('id', linkId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-shares', agreementId] });
      toast({ title: 'Link revoked' });
    },
  });

  const buildShareUrl = (token: string) =>
    `${window.location.origin}/agreement/view/${token}`;

  return {
    shares: sharesQuery.data ?? [],
    isLoading: sharesQuery.isLoading,
    createShareLink,
    revokeShareLink,
    buildShareUrl,
  };
};

export const useAgreementSigners = (agreementId: string | undefined) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  const partiesQuery = useQuery({
    queryKey: ['agreement-parties-mgmt', agreementId],
    queryFn: async () => {
      if (!agreementId) return [];
      const { data, error } = await (supabase as any)
        .from('agreement_parties')
        .select('*')
        .eq('agreement_id', agreementId)
        .order('signing_order', { ascending: true });
      if (error) throw error;
      return data as AgreementParty[];
    },
    enabled: !!agreementId,
  });

  const addParty = useMutation({
    mutationFn: async (input: {
      party_name: string;
      legal_name?: string;
      email?: string;
      role: string;
      designation?: string;
      signing_order?: number;
    }) => {
      if (!agreementId || !tenantId) throw new Error('Missing context');
      const { data, error } = await (supabase as any)
        .from('agreement_parties')
        .insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          party_name: input.party_name,
          legal_name: input.legal_name ?? null,
          email: input.email ?? null,
          role: input.role,
          designation: input.designation ?? null,
          signing_order: input.signing_order ?? 1,
          signed: false,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-parties-mgmt', agreementId] });
      queryClient.invalidateQueries({ queryKey: ['agreement-parties', agreementId] });
      toast({ title: 'Signer added' });
    },
    onError: (e: any) => {
      toast({ title: 'Failed to add signer', description: e.message, variant: 'destructive' });
    },
  });

  const removeParty = useMutation({
    mutationFn: async (partyId: string) => {
      const { error } = await (supabase as any)
        .from('agreement_parties')
        .delete()
        .eq('id', partyId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-parties-mgmt', agreementId] });
    },
  });

  const markSigned = useMutation({
    mutationFn: async ({ partyId, signatureData, method }: {
      partyId: string;
      signatureData: string;
      method?: string;
    }) => {
      const { error } = await (supabase as any)
        .from('agreement_parties')
        .update({
          signed: true,
          signed_at: new Date().toISOString(),
          signature_data: signatureData,
          signature_method: method ?? 'typed',
        })
        .eq('id', partyId);
      if (error) throw error;

      if (agreementId && tenantId) {
        await (supabase as any).from('agreement_activity').insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          activity_type: 'signed',
          actor_id: user?.id ?? null,
          description: 'Signature captured',
        });

        // If all parties signed, set status = signed
        const { data: parties } = await (supabase as any)
          .from('agreement_parties')
          .select('signed')
          .eq('agreement_id', agreementId);
        const allSigned = parties && parties.length > 0 && parties.every((p: any) => p.signed);
        if (allSigned) {
          await (supabase as any)
            .from('agreements')
            .update({ status: 'signed', signed_date: new Date().toISOString().slice(0, 10) })
            .eq('id', agreementId);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-parties-mgmt', agreementId] });
      queryClient.invalidateQueries({ queryKey: ['agreement-parties', agreementId] });
      queryClient.invalidateQueries({ queryKey: ['agreement', agreementId] });
      toast({ title: 'Signature recorded' });
    },
  });

  return {
    parties: partiesQuery.data ?? [],
    isLoading: partiesQuery.isLoading,
    addParty,
    removeParty,
    markSigned,
  };
};
