import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DocumentShare {
  id: string;
  document_id: string;
  share_token: string;
  password_hash: string | null;
  expires_at: string | null;
  is_active: boolean;
  max_downloads: number | null;
  download_count: number;
  view_count: number;
  created_by: string | null;
  created_at: string;
}

export const useDocumentShares = (documentId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, tenantId } = useAuth();

  const { data: shares = [], isLoading } = useQuery({
    queryKey: ['document-shares', documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_shares')
        .select('*')
        .eq('document_id', documentId!)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as DocumentShare[];
    },
    enabled: !!documentId && !!user,
  });

  const createShare = useMutation({
    mutationFn: async ({ documentId, password, expiresAt, maxDownloads }: {
      documentId: string;
      password?: string;
      expiresAt?: string;
      maxDownloads?: number;
    }) => {
      const insertData: any = {
        tenant_id: tenantId,
        document_id: documentId,
        created_by: user?.id,
      };
      if (password) insertData.password_hash = password; // In production, hash this
      if (expiresAt) insertData.expires_at = expiresAt;
      if (maxDownloads) insertData.max_downloads = maxDownloads;

      const { data, error } = await supabase.from('document_shares')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data as DocumentShare;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-shares'] });
      toast({ title: 'Share link created' });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to create share link', description: err.message, variant: 'destructive' });
    },
  });

  const deactivateShare = useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase.from('document_shares')
        .update({ is_active: false } as any)
        .eq('id', shareId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-shares'] });
      toast({ title: 'Share link deactivated' });
    },
  });

  const getShareUrl = (token: string) => {
    return `${window.location.origin}/shared/doc/${token}`;
  };

  return { shares, isLoading, createShare, deactivateShare, getShareUrl };
};
