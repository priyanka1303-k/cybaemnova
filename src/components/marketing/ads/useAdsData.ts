import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { AdPlatform } from './types';

export const useAdCampaigns = (platform: AdPlatform) => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['ad_campaigns', tenantId, platform],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('ad_campaigns')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('platform', platform)
        .is('archived_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });
};

export const useAdDailyMetrics = (platform: AdPlatform, days = 30) => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['ad_daily_metrics', tenantId, platform, days],
    queryFn: async () => {
      if (!tenantId) return [];
      const since = new Date();
      since.setDate(since.getDate() - days);
      const { data, error } = await supabase
        .from('ad_daily_metrics')
        .select('*, ad_campaigns!inner(platform, tenant_id)')
        .eq('tenant_id', tenantId)
        .eq('ad_campaigns.platform', platform)
        .gte('metric_date', since.toISOString().slice(0, 10))
        .order('metric_date', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });
};

export const useAdConnections = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['ad_platform_connections', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('ad_platform_connections')
        .select('*, ad_accounts(*)')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });
};
