import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DocumentESign {
  id: string;
  document_id: string;
  provider: string;
  envelope_id: string | null;
  signer_email: string;
  signer_name: string | null;
  status: string;
  sent_at: string | null;
  viewed_at: string | null;
  signed_at: string | null;
  declined_at: string | null;
  sent_by: string | null;
  created_at: string;
}

export const useDocumentESign = (documentId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, tenantId } = useAuth();

  const { data: esignRequests = [], isLoading } = useQuery({
    queryKey: ['document-esign', documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_esign')
        .select('*')
        .eq('document_id', documentId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as DocumentESign[];
    },
    enabled: !!documentId && !!user,
  });

  const sendForSignature = useMutation({
    mutationFn: async ({ documentId, signerEmail, signerName }: {
      documentId: string;
      signerEmail: string;
      signerName: string;
    }) => {
      // Create e-sign record (DocuSign integration would call the API here)
      const { data, error } = await supabase.from('document_esign').insert({
        tenant_id: tenantId,
        document_id: documentId,
        provider: 'docusign',
        signer_email: signerEmail,
        signer_name: signerName,
        status: 'sent',
        sent_at: new Date().toISOString(),
        sent_by: user?.id,
      } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-esign'] });
      toast({ title: 'Document sent for signature' });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to send for signature', description: err.message, variant: 'destructive' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ esignId, status }: { esignId: string; status: string }) => {
      const updateData: any = { status, updated_at: new Date().toISOString() };
      if (status === 'viewed') updateData.viewed_at = new Date().toISOString();
      if (status === 'signed') updateData.signed_at = new Date().toISOString();
      if (status === 'declined') updateData.declined_at = new Date().toISOString();

      const { error } = await supabase.from('document_esign')
        .update(updateData)
        .eq('id', esignId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-esign'] });
      toast({ title: 'E-sign status updated' });
    },
  });

  return { esignRequests, isLoading, sendForSignature, updateStatus };
};
