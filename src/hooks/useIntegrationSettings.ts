import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IntegrationSetting {
  id: string;
  integration_name: string;
  provider_type: string | null;
  is_enabled: boolean | null;
  environment: string | null;
  api_key_encrypted: string | null;
  api_secret_encrypted: string | null;
  oauth_access_token: string | null;
  oauth_refresh_token: string | null;
  oauth_expires_at: string | null;
  webhook_secret: string | null;
  default_currency: string | null;
  sync_customers: boolean | null;
  sync_invoices: boolean | null;
  sync_payments: boolean | null;
  auto_log_emails: boolean | null;
  allow_sales_email: boolean | null;
  sla_emails_enabled: boolean | null;
  last_sync_at: string | null;
  last_sync_status: string | null;
  connection_status: string | null;
  error_message: string | null;
  organization_id: string | null;
  from_email: string | null;
  settings: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface SyncLog {
  id: string;
  integration_name: string;
  action: string;
  record_type: string | null;
  record_id: string | null;
  status: string;
  error_message: string | null;
  request_payload: Record<string, any> | null;
  response_payload: Record<string, any> | null;
  created_at: string;
  created_by: string | null;
}

export const useIntegrationSettings = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ['integration_settings_full'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .order('provider_type', { ascending: true });
      if (error) throw error;
      return data as IntegrationSetting[];
    },
  });

  const { data: syncLogs = [], isLoading: logsLoading, refetch: refetchLogs } = useQuery({
    queryKey: ['integration_sync_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('integration_sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as SyncLog[];
    },
  });

  const updateIntegration = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<IntegrationSetting> & { id: string }) => {
      const { error } = await supabase
        .from('integration_settings')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings_full'] });
      toast({ title: 'Integration settings updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  const testConnection = useMutation({
    mutationFn: async (integration: IntegrationSetting) => {
      // Log the test attempt
      const { data: userData } = await supabase.auth.getUser();
      
      await supabase.from('integration_sync_logs').insert({
        integration_name: integration.integration_name,
        action: 'test',
        status: 'pending',
        created_by: userData.user?.id,
      });

      // Call edge function to test connection
      const { data, error } = await supabase.functions.invoke('test-integration', {
        body: { 
          integration_name: integration.integration_name,
          integration_id: integration.id 
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings_full'] });
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ 
        title: data.success ? 'Connection successful' : 'Connection failed',
        description: data.message,
        variant: data.success ? 'default' : 'destructive'
      });
    },
    onError: (error: Error) => {
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ title: 'Test failed', description: error.message, variant: 'destructive' });
    },
  });

  const syncNow = useMutation({
    mutationFn: async (integration: IntegrationSetting) => {
      const { data: userData } = await supabase.auth.getUser();
      
      await supabase.from('integration_sync_logs').insert({
        integration_name: integration.integration_name,
        action: 'sync',
        status: 'pending',
        created_by: userData.user?.id,
      });

      const { data, error } = await supabase.functions.invoke('sync-integration', {
        body: { 
          integration_name: integration.integration_name,
          integration_id: integration.id 
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings_full'] });
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ 
        title: 'Sync initiated',
        description: data?.message || 'Synchronization in progress...'
      });
    },
    onError: (error: Error) => {
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ title: 'Sync failed', description: error.message, variant: 'destructive' });
    },
  });

  const disconnect = useMutation({
    mutationFn: async (integration: IntegrationSetting) => {
      const { data: userData } = await supabase.auth.getUser();

      await supabase.from('integration_sync_logs').insert({
        integration_name: integration.integration_name,
        action: 'disconnect',
        status: 'success',
        created_by: userData.user?.id,
      });

      const { error } = await supabase
        .from('integration_settings')
        .update({
          is_enabled: false,
          connection_status: 'not_connected',
          oauth_access_token: null,
          oauth_refresh_token: null,
          oauth_expires_at: null,
          api_key_encrypted: null,
          api_secret_encrypted: null,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', integration.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings_full'] });
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ title: 'Integration disconnected' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to disconnect', description: error.message, variant: 'destructive' });
    },
  });

  const retrySyncLog = useMutation({
    mutationFn: async (log: SyncLog) => {
      const { data: userData } = await supabase.auth.getUser();
      
      // Update old log status
      await supabase.from('integration_sync_logs')
        .update({ status: 'retrying' })
        .eq('id', log.id);

      // Create new retry attempt
      await supabase.from('integration_sync_logs').insert({
        integration_name: log.integration_name,
        action: 'retry',
        record_type: log.record_type,
        record_id: log.record_id,
        status: 'pending',
        created_by: userData.user?.id,
      });

      const { data, error } = await supabase.functions.invoke('sync-integration', {
        body: { 
          integration_name: log.integration_name,
          record_type: log.record_type,
          record_id: log.record_id,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ title: 'Retry initiated' });
    },
    onError: (error: Error) => {
      queryClient.invalidateQueries({ queryKey: ['integration_sync_logs'] });
      toast({ title: 'Retry failed', description: error.message, variant: 'destructive' });
    },
  });

  const paymentIntegrations = integrations.filter(i => i.provider_type === 'payment');
  const emailIntegrations = integrations.filter(i => i.provider_type === 'email');
  const accountingIntegrations = integrations.filter(i => i.provider_type === 'accounting');

  return { 
    integrations, 
    paymentIntegrations,
    emailIntegrations,
    accountingIntegrations,
    syncLogs,
    isLoading, 
    logsLoading,
    refetchLogs,
    updateIntegration, 
    testConnection,
    syncNow,
    disconnect,
    retrySyncLog,
  };
};
