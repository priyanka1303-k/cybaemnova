import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TenantApiKey {
  id: string;
  tenant_id: string;
  key_name: string;
  api_key_prefix: string;
  permissions: string[];
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  is_active: boolean;
  last_used_at?: string;
  usage_count: number;
  expires_at?: string;
  created_by: string;
  created_at: string;
}

export interface WebhookSubscription {
  id: string;
  tenant_id: string;
  event_type: string;
  endpoint_url: string;
  is_active: boolean;
  retry_count: number;
  last_triggered_at?: string;
  failure_count: number;
  created_by: string;
  created_at: string;
}

export const WEBHOOK_EVENTS = [
  { key: 'lead.created', label: 'Lead Created' },
  { key: 'lead.updated', label: 'Lead Updated' },
  { key: 'deal.created', label: 'Deal Created' },
  { key: 'deal.closed', label: 'Deal Closed' },
  { key: 'payment.received', label: 'Payment Received' },
  { key: 'client.created', label: 'Client Created' },
  { key: 'client.updated', label: 'Client Updated' },
  { key: 'delivery.completed', label: 'Delivery Completed' },
  { key: 'ticket.created', label: 'Ticket Created' },
  { key: 'ticket.resolved', label: 'Ticket Resolved' },
];

export const useApiKeys = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: apiKeys = [], isLoading } = useQuery({
    queryKey: ['tenant-api-keys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenant_api_keys')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as TenantApiKey[];
    },
  });

  const createApiKey = useMutation({
    mutationFn: async (keyData: Partial<TenantApiKey>) => {
      // Generate a new API key
      const apiKey = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      const prefix = apiKey.substring(0, 8);
      
      // Hash the key for storage (in production, use proper hashing)
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(apiKey));
      const hashArray = Array.from(new Uint8Array(hash));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user?.id)
        .single();

      const { data, error } = await supabase
        .from('tenant_api_keys')
        .insert({
          key_name: keyData.key_name,
          api_key_hash: hashHex,
          api_key_prefix: prefix,
          permissions: keyData.permissions || ['read'],
          rate_limit_per_minute: keyData.rate_limit_per_minute || 60,
          rate_limit_per_day: keyData.rate_limit_per_day || 10000,
          tenant_id: profile?.tenant_id,
          created_by: userData.user?.id,
          expires_at: keyData.expires_at,
        })
        .select()
        .single();

      if (error) throw error;
      return { ...data, fullKey: apiKey };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tenant-api-keys'] });
      toast({ 
        title: 'API Key Created', 
        description: `Key: ${data.fullKey}. Copy it now - you won't see it again!` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create API key', description: error.message, variant: 'destructive' });
    },
  });

  const revokeApiKey = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('tenant_api_keys')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-api-keys'] });
      toast({ title: 'API Key revoked' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to revoke key', description: error.message, variant: 'destructive' });
    },
  });

  return { apiKeys, isLoading, createApiKey, revokeApiKey };
};

export const useWebhooks = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: webhooks = [], isLoading } = useQuery({
    queryKey: ['webhook-subscriptions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_subscriptions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as WebhookSubscription[];
    },
  });

  const createWebhook = useMutation({
    mutationFn: async (webhookData: Partial<WebhookSubscription>) => {
      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user?.id)
        .single();

      const { data, error } = await supabase
        .from('webhook_subscriptions')
        .insert({
          event_type: webhookData.event_type,
          endpoint_url: webhookData.endpoint_url,
          tenant_id: profile?.tenant_id,
          created_by: userData.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-subscriptions'] });
      toast({ title: 'Webhook created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create webhook', description: error.message, variant: 'destructive' });
    },
  });

  const toggleWebhook = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('webhook_subscriptions')
        .update({ is_active: isActive })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-subscriptions'] });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update webhook', description: error.message, variant: 'destructive' });
    },
  });

  const deleteWebhook = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('webhook_subscriptions')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-subscriptions'] });
      toast({ title: 'Webhook deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete webhook', description: error.message, variant: 'destructive' });
    },
  });

  return { webhooks, isLoading, createWebhook, toggleWebhook, deleteWebhook, WEBHOOK_EVENTS };
};
