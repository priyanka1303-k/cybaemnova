import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LeadIntegrationSetting {
  id: string;
  integration_name: string;
  display_name: string;
  is_enabled: boolean;
  oauth_access_token: string | null;
  oauth_refresh_token: string | null;
  oauth_expires_at: string | null;
  webhook_secret: string | null;
  api_key: string | null;
  account_id: string | null;
  form_ids: string[];
  settings: Record<string, any>;
  connection_status: string;
  last_sync_at: string | null;
  last_sync_status: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadSyncLog {
  id: string;
  integration_name: string;
  action: string;
  status: string;
  lead_id: string | null;
  external_lead_id: string | null;
  request_payload: Record<string, any> | null;
  response_payload: Record<string, any> | null;
  error_message: string | null;
  is_duplicate: boolean;
  created_at: string;
}

export const useLeadIntegrations = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch all lead integration settings
  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ['lead_integration_settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_integration_settings')
        .select('*')
        .order('display_name');
      if (error) throw error;
      return data as LeadIntegrationSetting[];
    },
  });

  // Fetch sync logs
  const { data: syncLogs = [], isLoading: logsLoading, refetch: refetchLogs } = useQuery({
    queryKey: ['lead_sync_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as LeadSyncLog[];
    },
  });

  // Update integration settings
  const updateIntegration = useMutation({
    mutationFn: async ({ id, ...data }: Partial<LeadIntegrationSetting> & { id: string }) => {
      const { error } = await supabase
        .from('lead_integration_settings')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead_integration_settings'] });
      toast({ title: 'Integration updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update integration', description: error.message, variant: 'destructive' });
    },
  });

  // Toggle integration enabled/disabled
  const toggleIntegration = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('lead_integration_settings')
        .update({ is_enabled: enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, { enabled }) => {
      queryClient.invalidateQueries({ queryKey: ['lead_integration_settings'] });
      toast({ title: enabled ? 'Integration enabled' : 'Integration disabled' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to toggle integration', description: error.message, variant: 'destructive' });
    },
  });

  // Regenerate webhook secret
  const regenerateSecret = useMutation({
    mutationFn: async (id: string) => {
      const newSecret = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      const { error } = await supabase
        .from('lead_integration_settings')
        .update({ webhook_secret: newSecret })
        .eq('id', id);
      if (error) throw error;
      return newSecret;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead_integration_settings'] });
      toast({ title: 'Webhook secret regenerated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to regenerate secret', description: error.message, variant: 'destructive' });
    },
  });

  // Regenerate API key
  const regenerateApiKey = useMutation({
    mutationFn: async (id: string) => {
      const newKey = 'cyb_' + Array.from(crypto.getRandomValues(new Uint8Array(24)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      const { error } = await supabase
        .from('lead_integration_settings')
        .update({ api_key: newKey })
        .eq('id', id);
      if (error) throw error;
      return newKey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead_integration_settings'] });
      toast({ title: 'API key regenerated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to regenerate API key', description: error.message, variant: 'destructive' });
    },
  });

  // Get integration stats
  const getIntegrationStats = (integrationName: string) => {
    const logs = syncLogs.filter(l => l.integration_name === integrationName);
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentLogs = logs.filter(l => new Date(l.created_at) >= last24h);
    
    return {
      total: logs.length,
      last24h: recentLogs.length,
      success: logs.filter(l => l.status === 'success').length,
      failed: logs.filter(l => l.status === 'failed').length,
      duplicates: logs.filter(l => l.is_duplicate).length,
    };
  };

  return {
    integrations,
    isLoading,
    syncLogs,
    logsLoading,
    refetchLogs,
    updateIntegration,
    toggleIntegration,
    regenerateSecret,
    regenerateApiKey,
    getIntegrationStats,
  };
};
