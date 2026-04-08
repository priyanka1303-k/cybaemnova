import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type ConnectorType = 'indiamart' | 'justdial' | 'sulekha' | 'linkedin' | 'job_portals';

export interface ProspectConnector {
  id: string;
  tenant_id: string;
  connector_type: ConnectorType;
  display_name: string;
  is_enabled: boolean;
  fetch_interval_minutes: number;
  keyword_filters: string[];
  service_mapping: Record<string, string>;
  last_fetched_at: string | null;
  last_error: string | null;
  total_fetched: number;
  credentials_configured: boolean;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ConnectorRun {
  id: string;
  connector_id: string;
  status: 'running' | 'success' | 'failed';
  records_fetched: number;
  records_created: number;
  records_skipped: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export const CONNECTOR_LABELS: Record<ConnectorType, { name: string; description: string; icon: string }> = {
  indiamart: { name: 'IndiaMART', description: 'Requirements & inquiries from IndiaMART', icon: '🏪' },
  justdial: { name: 'Justdial', description: 'Business listings & service inquiries', icon: '📞' },
  sulekha: { name: 'Sulekha', description: 'Service requests & lead generation', icon: '📋' },
  linkedin: { name: 'LinkedIn', description: 'Keyword-based prospect detection', icon: '💼' },
  job_portals: { name: 'Job Portals', description: 'Hiring signals from Naukri, Indeed, etc.', icon: '👥' },
};

export const useProspectConnectors = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: connectors, isLoading } = useQuery({
    queryKey: ['prospect-connectors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_connectors')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as ProspectConnector[];
    },
  });

  const { data: recentRuns } = useQuery({
    queryKey: ['prospect-connector-runs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_connector_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []) as unknown as ConnectorRun[];
    },
  });

  const initializeConnectors = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const types: ConnectorType[] = ['indiamart', 'justdial', 'sulekha', 'linkedin', 'job_portals'];
      const rows = types.map(t => ({
        tenant_id: profile.tenant_id,
        connector_type: t,
        display_name: CONNECTOR_LABELS[t].name,
        is_enabled: false,
        fetch_interval_minutes: 30,
      }));

      const { error } = await supabase.from('prospect_connectors').upsert(rows as any, { onConflict: 'tenant_id,connector_type' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospect-connectors'] });
      toast({ title: 'Connectors initialized' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to initialize connectors', description: err.message, variant: 'destructive' });
    },
  });

  const toggleConnector = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('prospect_connectors')
        .update({ is_enabled: enabled } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospect-connectors'] });
    },
  });

  const fetchConnector = useMutation({
    mutationFn: async ({ connectorId, connectorType, count }: { connectorId: string; connectorType: string; count?: number }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const { data, error } = await supabase.functions.invoke('prospect-connector-fetch', {
        body: { connectorId, connectorType, tenantId: profile.tenant_id, count: count || 5 },
      });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || 'Fetch failed');
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['prospect-connectors'] });
      queryClient.invalidateQueries({ queryKey: ['prospect-connector-runs'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({
        title: '✅ Connector Fetch Complete',
        description: `${data.created} new prospects, ${data.skipped} duplicates skipped`,
      });
    },
    onError: (err: Error) => {
      toast({ title: 'Connector fetch failed', description: err.message, variant: 'destructive' });
    },
  });

  return {
    connectors: connectors || [],
    recentRuns: recentRuns || [],
    isLoading,
    initializeConnectors: initializeConnectors.mutate,
    isInitializing: initializeConnectors.isPending,
    toggleConnector: toggleConnector.mutate,
    fetchConnector: fetchConnector.mutate,
    isFetching: fetchConnector.isPending,
  };
};
