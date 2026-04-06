import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface EmailSyncAccount {
  id: string;
  tenant_id: string | null;
  user_id: string;
  provider: 'google' | 'microsoft';
  email_address: string;
  sync_enabled: boolean;
  last_sync_at: string | null;
  last_sync_status: string;
  connection_status: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export const useEmailSyncAccounts = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: syncAccounts = [], isLoading } = useQuery({
    queryKey: ['email-sync-accounts', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('email_sync_accounts') as any)
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as EmailSyncAccount[];
    },
  });

  const connectAccount = useMutation({
    mutationFn: async (params: {
      provider: 'google' | 'microsoft';
      emailAddress: string;
      tenantId?: string;
    }) => {
      // In production, this would initiate OAuth flow
      // For now, create the account record (OAuth flow placeholder)
      const { error } = await (supabase
        .from('email_sync_accounts') as any)
        .insert({
          user_id: user!.id,
          provider: params.provider,
          email_address: params.emailAddress,
          tenant_id: params.tenantId || null,
          connection_status: 'connected',
          sync_enabled: true,
          last_sync_status: 'pending',
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-sync-accounts'] });
      toast({ title: 'Email account connected successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to connect email', description: err.message, variant: 'destructive' });
    },
  });

  const disconnectAccount = useMutation({
    mutationFn: async (accountId: string) => {
      const { error } = await (supabase
        .from('email_sync_accounts') as any)
        .update({ connection_status: 'disconnected', sync_enabled: false })
        .eq('id', accountId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-sync-accounts'] });
      toast({ title: 'Email account disconnected' });
    },
  });

  const toggleSync = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await (supabase
        .from('email_sync_accounts') as any)
        .update({ sync_enabled: enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, { enabled }) => {
      queryClient.invalidateQueries({ queryKey: ['email-sync-accounts'] });
      toast({ title: enabled ? 'Email sync enabled' : 'Email sync paused' });
    },
  });

  return {
    syncAccounts,
    isLoading,
    connectAccount,
    disconnectAccount,
    toggleSync,
  };
};
