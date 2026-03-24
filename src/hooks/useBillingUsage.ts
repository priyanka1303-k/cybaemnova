import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { usePlanFeatures } from './usePlanFeatures';
import { supabase } from '@/integrations/supabase/client';

export interface BillingUsageMetric {
  key: string;
  label: string;
  current: number;
  limit: number | null;
  percent: number;
  icon: string;
  status: 'ok' | 'warning' | 'critical';
}

export interface BillingUsageHistory {
  date: string;
  users: number;
  devices: number;
  storage: number;
}

export const useBillingUsage = () => {
  const { tenant } = useTenant();
  const { planInfo, getFeatureLimit } = usePlanFeatures();
  const [metrics, setMetrics] = useState<BillingUsageMetric[]>([]);
  const [history, setHistory] = useState<BillingUsageHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsage = useCallback(async () => {
    if (!tenant) {
      setMetrics([]);
      setLoading(false);
      return;
    }

    try {
      const [membersRes, devicesRes, usageLogsRes] = await Promise.all([
        supabase
          .from('tenant_memberships')
          .select('id', { count: 'exact' })
          .eq('tenant_id', tenant.id)
          .eq('is_active', true),
        (supabase as any)
          .from('monitored_devices')
          .select('id', { count: 'exact' })
          .eq('tenant_id', tenant.id),
        supabase
          .from('feature_usage_logs')
          .select('feature_key, usage_value, recorded_at')
          .eq('tenant_id', tenant.id)
          .eq('feature_key', 'storage_used_mb')
          .order('recorded_at', { ascending: false })
          .limit(1),
      ]);

      const userCount = membersRes.count || 0;
      const deviceCount = devicesRes.count || 0;
      const storageUsed = (usageLogsRes.data as any[])?.[0]?.usage_value || 0;

      const maxUsers = planInfo?.max_users || tenant.max_users || tenant.user_limit || 10;
      const maxDevices = getFeatureLimit('device_limit') ?? null;
      const maxStorage = planInfo?.max_storage_mb ?? null;

      const calcMetric = (key: string, label: string, current: number, limit: number | null, icon: string): BillingUsageMetric => {
        const percent = limit ? Math.min(100, Math.round((current / limit) * 100)) : 0;
        const status = !limit ? 'ok' : percent >= 90 ? 'critical' : percent >= 75 ? 'warning' : 'ok';
        return { key, label, current, limit, percent, icon, status };
      };

      setMetrics([
        calcMetric('users', 'Active Users', userCount, maxUsers, 'users'),
        calcMetric('devices', 'Monitored Devices', deviceCount, maxDevices, 'monitor'),
        calcMetric('storage', 'Storage (MB)', storageUsed, maxStorage, 'hard-drive'),
        calcMetric('projects', 'Projects', 0, planInfo?.max_projects ?? null, 'folder'),
        calcMetric('ai_tokens', 'AI Tokens', 0, planInfo?.max_ai_tokens ?? null, 'brain'),
      ]);

      // Last 30 days history
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: historyData } = await supabase
        .from('feature_usage_logs')
        .select('feature_key, usage_value, period_start')
        .eq('tenant_id', tenant.id)
        .gte('period_start', thirtyDaysAgo.toISOString().split('T')[0])
        .order('period_start');

      const dateMap = new Map<string, BillingUsageHistory>();
      (historyData as any[] || []).forEach((log: any) => {
        const date = log.period_start;
        if (!dateMap.has(date)) {
          dateMap.set(date, { date, users: userCount, devices: deviceCount, storage: 0 });
        }
        const entry = dateMap.get(date)!;
        if (log.feature_key === 'storage_used_mb') entry.storage = log.usage_value;
      });

      const historyArr: BillingUsageHistory[] = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        historyArr.push(dateMap.get(dateStr) || { date: dateStr, users: 0, devices: 0, storage: 0 });
      }
      setHistory(historyArr);
    } catch (err) {
      console.error('Error fetching billing usage:', err);
    } finally {
      setLoading(false);
    }
  }, [tenant, planInfo, getFeatureLimit]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const isOverLimit = useCallback((metricKey: string): boolean => {
    const m = metrics.find(x => x.key === metricKey);
    if (!m || !m.limit) return false;
    return m.current >= m.limit;
  }, [metrics]);

  return { metrics, history, loading, isOverLimit, refetch: fetchUsage };
};
