import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IntegrationMaster {
  id: string;
  name: string;
  slug: string;
  category: 'billing' | 'communication' | 'marketing' | 'storage' | 'ai_enrichment' | 'analytics';
  auth_type: 'api_key' | 'oauth2' | 'webhook' | 'smtp';
  description: string;
  logo_url?: string;
  docs_url?: string;
  is_active: boolean;
  required_plan: 'starter' | 'growth' | 'enterprise';
  created_at: string;
}

export interface TenantIntegration {
  id: string;
  tenant_id: string;
  integration_id: string;
  credentials: Record<string, string>;
  refresh_token?: string;
  access_token?: string;
  token_expiry?: string;
  is_enabled: boolean;
  connection_status: 'connected' | 'disconnected' | 'error' | 'pending';
  last_synced_at?: string;
  error_message?: string;
  sync_frequency: 'manual' | 'hourly' | 'daily' | 'realtime';
  webhook_url?: string;
  created_at: string;
  updated_at: string;
  integration?: IntegrationMaster;
}

export interface IntegrationLog {
  id: string;
  tenant_id: string;
  integration_id?: string;
  tenant_integration_id?: string;
  event_type: string;
  entity_type?: string;
  entity_id?: string;
  status: 'success' | 'failed' | 'pending' | 'retrying';
  error_message?: string;
  duration_ms?: number;
  ip_address?: string;
  created_at: string;
  integration?: { name: string; slug: string };
}

export const CATEGORY_LABELS: Record<string, string> = {
  billing: 'Billing & Accounting',
  communication: 'Email & Communication',
  marketing: 'Marketing & Ads',
  storage: 'File Storage',
  ai_enrichment: 'AI & Enrichment',
  analytics: 'Analytics & BI',
};

export const CATEGORY_ICONS: Record<string, string> = {
  billing: '🧾',
  communication: '📧',
  marketing: '📣',
  storage: '📂',
  ai_enrichment: '🧠',
  analytics: '📊',
};

export const PLAN_COLORS: Record<string, string> = {
  starter: 'bg-secondary text-secondary-foreground',
  growth: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  enterprise: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
};

const getTenantContext = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, tenant_id')
    .eq('id', user.id)
    .single();
  if (!profile?.tenant_id) throw new Error('No tenant context');
  return { userId: user.id, tenantId: profile.tenant_id };
};

export const useIntegrationMaster = () => {
  return useQuery({
    queryKey: ['integrations-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('integrations_master')
        .select('*')
        .eq('is_active', true)
        .order('category')
        .order('name');
      if (error) throw error;
      return data as IntegrationMaster[];
    },
  });
};

export const useTenantIntegrations = () => {
  return useQuery({
    queryKey: ['tenant-integrations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenant_integrations')
        .select('*, integration:integrations_master(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as TenantIntegration[];
    },
  });
};

export const useIntegrationLogs = (integrationId?: string, limit = 100) => {
  return useQuery({
    queryKey: ['integration-logs', integrationId, limit],
    queryFn: async () => {
      let query = supabase
        .from('integration_logs')
        .select('*, integration:integrations_master(name, slug)')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (integrationId) {
        query = query.eq('integration_id', integrationId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as IntegrationLog[];
    },
  });
};

export const useIntegrationActions = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const logEvent = async (params: {
    tenant_id: string;
    integration_id?: string;
    tenant_integration_id?: string;
    event_type: string;
    status: 'success' | 'failed' | 'pending' | 'retrying';
    error_message?: string;
    duration_ms?: number;
  }) => {
    try {
      await supabase.from('integration_logs').insert(params);
    } catch (e) {
      console.warn('Failed to log integration event', e);
    }
  };

  const connectIntegration = useMutation({
    mutationFn: async ({
      integrationId,
      credentials,
      syncFrequency = 'manual',
    }: {
      integrationId: string;
      credentials: Record<string, string>;
      syncFrequency?: string;
    }) => {
      const { userId, tenantId } = await getTenantContext();
      const startTime = Date.now();

      const { data: existing } = await supabase
        .from('tenant_integrations')
        .select('id')
        .eq('tenant_id', tenantId)
        .eq('integration_id', integrationId)
        .maybeSingle();

      const payload = {
        tenant_id: tenantId,
        integration_id: integrationId,
        credentials,
        is_enabled: true,
        connection_status: 'connected' as const,
        sync_frequency: syncFrequency,
        created_by: userId,
      };

      let result;
      if (existing) {
        const { data, error } = await supabase
          .from('tenant_integrations')
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        result = data;
      } else {
        const { data, error } = await supabase
          .from('tenant_integrations')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        result = data;
      }

      await logEvent({
        tenant_id: tenantId,
        integration_id: integrationId,
        tenant_integration_id: result.id,
        event_type: 'connect',
        status: 'success',
        duration_ms: Date.now() - startTime,
      });

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-integrations'] });
      queryClient.invalidateQueries({ queryKey: ['integration-logs'] });
      toast({ title: 'Integration connected successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to connect integration', description: error.message, variant: 'destructive' });
    },
  });

  const disconnectIntegration = useMutation({
    mutationFn: async (tenantIntegrationId: string) => {
      const { tenantId } = await getTenantContext();
      const { data, error } = await supabase
        .from('tenant_integrations')
        .update({
          is_enabled: false,
          connection_status: 'disconnected',
          access_token: null,
          refresh_token: null,
          credentials: {},
        })
        .eq('id', tenantIntegrationId)
        .select()
        .single();
      if (error) throw error;

      await logEvent({
        tenant_id: tenantId,
        tenant_integration_id: tenantIntegrationId,
        event_type: 'disconnect',
        status: 'success',
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-integrations'] });
      queryClient.invalidateQueries({ queryKey: ['integration-logs'] });
      toast({ title: 'Integration disconnected' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to disconnect', description: error.message, variant: 'destructive' });
    },
  });

  const toggleIntegration = useMutation({
    mutationFn: async ({ id, is_enabled }: { id: string; is_enabled: boolean }) => {
      const { error } = await supabase
        .from('tenant_integrations')
        .update({ is_enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-integrations'] });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to toggle integration', description: error.message, variant: 'destructive' });
    },
  });

  const syncNow = useMutation({
    mutationFn: async (tenantIntegration: TenantIntegration) => {
      const { tenantId } = await getTenantContext();
      const startTime = Date.now();
      const { error } = await supabase
        .from('tenant_integrations')
        .update({ last_synced_at: new Date().toISOString() })
        .eq('id', tenantIntegration.id);
      if (error) throw error;

      await logEvent({
        tenant_id: tenantId,
        integration_id: tenantIntegration.integration_id,
        tenant_integration_id: tenantIntegration.id,
        event_type: 'sync',
        status: 'success',
        duration_ms: Date.now() - startTime,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-integrations'] });
      queryClient.invalidateQueries({ queryKey: ['integration-logs'] });
      toast({ title: 'Sync triggered' });
    },
    onError: (error: Error) => {
      toast({ title: 'Sync failed', description: error.message, variant: 'destructive' });
    },
  });

  return { connectIntegration, disconnectIntegration, toggleIntegration, syncNow };
};
