import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { toast } from 'sonner';

export interface EmailOAuthAccount {
  id: string;
  provider: 'google' | 'microsoft';
  email: string;
  is_active: boolean;
  last_sync_at: string | null;
  created_at: string;
}

export interface EmailThread {
  id: string;
  external_thread_id: string | null;
  subject: string | null;
  lead_id: string | null;
  prospect_id: string | null;
  client_id: string | null;
  last_message_at: string | null;
  message_count: number;
  is_read: boolean;
  snippet: string | null;
}

export interface EmailMessage {
  id: string;
  thread_id: string;
  direction: 'inbound' | 'outbound';
  from_email: string | null;
  from_name: string | null;
  to_emails: string[] | null;
  cc_emails: string[] | null;
  subject: string | null;
  body_html: string | null;
  body_text: string | null;
  snippet: string | null;
  has_attachments: boolean;
  sent_at: string | null;
  is_read: boolean;
}

export function useEmailOAuth() {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const currentTenantId = tenant?.id;
  const [accounts, setAccounts] = useState<EmailOAuthAccount[]>([]);
  const [configuredProviders, setConfiguredProviders] = useState<{ google: boolean; microsoft: boolean }>({ google: false, microsoft: false });
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchAccounts = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data } = await supabase.functions.invoke('email-oauth', {
        body: { action: 'list_accounts' },
      });
      setAccounts(data?.accounts || []);
      if (data?.configured_providers) {
        setConfiguredProviders(data.configured_providers);
      }
    } catch (err) {
      console.error('Failed to fetch OAuth accounts:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const connectProvider = useCallback(async (provider: 'google' | 'microsoft') => {
    if (!user || !currentTenantId) {
      toast.error('Please log in first');
      return;
    }
    try {
      const redirectUri = `${window.location.origin}/oauth/callback`;
      const { data, error } = await supabase.functions.invoke('email-oauth', {
        body: {
          action: 'get_auth_url',
          provider,
          redirect_uri: redirectUri,
          tenant_id: currentTenantId,
        },
      });

      if (error || data?.error) {
        toast.error(data?.error || 'Failed to get auth URL');
        return;
      }

      // Open OAuth popup
      const popup = window.open(data.auth_url, 'oauth_popup', 'width=600,height=700,scrollbars=yes');
      if (!popup) {
        toast.error('Please allow popups for OAuth authentication');
        // Fallback to redirect
        window.location.href = data.auth_url;
        return;
      }

      // Listen for callback message
      const handleMessage = async (event: MessageEvent) => {
        if (event.data?.type === 'oauth_callback') {
          window.removeEventListener('message', handleMessage);
          popup.close();

          const { code, provider: cbProvider } = event.data;
          if (code) {
            const { data: exchangeData, error: exchangeError } = await supabase.functions.invoke('email-oauth', {
              body: {
                action: 'exchange_code',
                provider: cbProvider,
                code,
                redirect_uri: redirectUri,
                tenant_id: currentTenantId,
              },
            });

            if (exchangeError || exchangeData?.error) {
              toast.error(exchangeData?.error || 'Failed to connect account');
            } else {
              toast.success(`${cbProvider === 'google' ? 'Gmail' : 'Outlook'} connected successfully!`);
              fetchAccounts();
            }
          }
        }
      };
      window.addEventListener('message', handleMessage);
    } catch (err) {
      toast.error('Failed to initiate OAuth');
    }
  }, [user, currentTenantId, fetchAccounts]);

  const disconnectAccount = useCallback(async (accountId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('email-oauth', {
        body: { action: 'disconnect', account_id: accountId },
      });
      if (error || data?.error) {
        toast.error('Failed to disconnect');
      } else {
        toast.success('Account disconnected');
        fetchAccounts();
      }
    } catch (err) {
      toast.error('Failed to disconnect');
    }
  }, [fetchAccounts]);

  const syncEmails = useCallback(async (accountId: string, entityIds?: { lead_id?: string; prospect_id?: string; client_id?: string }) => {
    setIsSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('email-oauth', {
        body: {
          action: 'sync_emails',
          account_id: accountId,
          ...entityIds,
        },
      });
      if (error || data?.error) {
        toast.error(data?.error || 'Sync failed');
      } else {
        toast.success(`Synced ${data.synced_count} emails`);
      }
    } catch (err) {
      toast.error('Email sync failed');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const sendEmail = useCallback(async (accountId: string, to: string, subject: string, html: string, cc?: string[]) => {
    try {
      const { data, error } = await supabase.functions.invoke('email-oauth', {
        body: { action: 'send_email', account_id: accountId, to, subject, html, cc },
      });
      if (error || data?.error) {
        toast.error(data?.error || 'Failed to send email');
        return false;
      }
      toast.success('Email sent successfully');
      return true;
    } catch (err) {
      toast.error('Failed to send email');
      return false;
    }
  }, []);

  const fetchThreads = useCallback(async (entityType: 'lead' | 'prospect' | 'client', entityId: string): Promise<EmailThread[]> => {
    const col = entityType === 'lead' ? 'lead_id' : entityType === 'prospect' ? 'prospect_id' : 'lead_id';
    const { data } = await supabase
      .from('email_threads')
      .select('id, external_thread_id, subject, lead_id, prospect_id, last_message_at, message_count, is_read, snippet')
      .eq(col, entityId)
      .order('last_message_at', { ascending: false });
    return (data as any as EmailThread[]) || [];
  }, []);

  const fetchMessages = useCallback(async (threadId: string): Promise<EmailMessage[]> => {
    const { data } = await supabase
      .from('email_messages')
      .select('id, thread_id, direction, from_email, from_name, to_emails, cc_emails, subject, body_html, body_text, snippet, has_attachments, sent_at, is_read')
      .eq('thread_id', threadId)
      .order('sent_at', { ascending: true });
    return (data as any as EmailMessage[]) || [];
  }, []);

  return {
    accounts,
    configuredProviders,
    isLoading,
    isSyncing,
    connectProvider,
    disconnectAccount,
    syncEmails,
    sendEmail,
    fetchAccounts,
    fetchThreads,
    fetchMessages,
  };
}
