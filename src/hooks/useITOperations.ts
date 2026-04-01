import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { notifyByRoles } from '@/lib/moduleNotifications';

export interface ServerMonitor {
  id: string; tenant_id: string; asset_id: string | null;
  hostname: string; ip_address: string | null; os: string | null;
  status: string; cpu_usage: number; ram_usage: number;
  disk_usage: number; uptime_hours: number;
  last_checked_at: string; created_at: string; updated_at: string;
}

export interface BackupMonitor {
  id: string; tenant_id: string; server_id: string | null;
  backup_name: string; backup_type: string; status: string;
  size_gb: number | null; last_backup_at: string | null;
  next_backup_at: string | null; retention_days: number;
  destination: string | null; error_message: string | null;
  created_at: string; updated_at: string;
}

export interface SecurityMonitor {
  id: string; tenant_id: string; server_id: string | null;
  firewall_status: string; antivirus_status: string;
  antivirus_last_scan: string | null; last_login_alert: string | null;
  last_login_alert_at: string | null; open_vulnerabilities: number;
  patches_pending: number; ssl_expiry: string | null;
  notes: string | null; created_at: string; updated_at: string;
}

export interface NetworkMonitor {
  id: string; tenant_id: string; asset_id: string | null;
  device_name: string; device_type: string; ip_address: string | null;
  status: string; uptime_percent: number; bandwidth_mbps: number;
  latency_ms: number; packet_loss_percent: number;
  last_checked_at: string; created_at: string; updated_at: string;
}

export interface ITAlert {
  id: string; tenant_id: string; alert_type: string;
  severity: string; status: string; title: string;
  description: string | null; source_type: string | null;
  source_id: string | null; asset_id: string | null;
  acknowledged_by: string | null; acknowledged_at: string | null;
  resolved_by: string | null; resolved_at: string | null;
  auto_task_created: boolean; task_id: string | null;
  created_at: string; updated_at: string;
}

export interface MonitoredDevice {
  id: string;
  tenant_id: string;
  device_name: string;
  ip_address: string | null;
  device_type: string;
  os_type: string | null;
  client_id: string | null;
  asset_id: string | null;
  status: string;
  monitoring_method: string;
  api_key: string | null;
  snmp_community: string | null;
  snmp_version: string | null;
  threshold_cpu: number;
  threshold_ram: number;
  threshold_disk: number;
  metrics_enabled: Record<string, boolean>;
  last_metric_at: string | null;
  last_cpu: number | null;
  last_ram: number | null;
  last_disk: number | null;
  last_uptime_hours: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  client_name?: string;
}

export interface MonitoringMetric {
  id: string;
  device_id: string;
  cpu_usage: number | null;
  ram_usage: number | null;
  disk_usage: number | null;
  uptime_hours: number | null;
  recorded_at: string;
}

export const useServerMonitors = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['server-monitors', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('it_server_monitors').select('*').order('hostname');
      if (error) throw error;
      return data as ServerMonitor[];
    },
    enabled: !!tenant?.id,
  });
};

export const useBackupMonitors = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['backup-monitors', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('it_backup_monitors').select('*').order('backup_name');
      if (error) throw error;
      return data as BackupMonitor[];
    },
    enabled: !!tenant?.id,
  });
};

export const useSecurityMonitors = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['security-monitors', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('it_security_monitors').select('*');
      if (error) throw error;
      return data as SecurityMonitor[];
    },
    enabled: !!tenant?.id,
  });
};

export const useNetworkMonitors = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['network-monitors', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('it_network_monitors').select('*').order('device_name');
      if (error) throw error;
      return data as NetworkMonitor[];
    },
    enabled: !!tenant?.id,
  });
};

export const useITAlerts = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['it-alerts', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('it_alerts').select('*').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data as ITAlert[];
    },
    enabled: !!tenant?.id,
  });
};

export const useAcknowledgeAlert = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase.from('it_alerts').update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() }).eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['it-alerts'] });
      toast({ title: 'Alert Acknowledged' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'support_itsm'],
        eventType: 'it_alert_acknowledged',
        title: 'IT Alert Acknowledged',
        message: 'An IT alert has been acknowledged.',
        module: 'it_operations',
        entityType: 'it_alert',
      });
    },
  });
};

export const useResolveAlert = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase.from('it_alerts').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['it-alerts'] });
      toast({ title: 'Alert Resolved' });
      notifyByRoles({
        roles: ['admin', 'support_itsm'],
        eventType: 'it_alert_resolved',
        title: 'IT Alert Resolved',
        message: 'An IT alert has been resolved.',
        module: 'it_operations',
        entityType: 'it_alert',
      });
    },
  });
};

// ---- Monitored Devices ----

export const useMonitoredDevices = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['monitored-devices', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monitored_devices')
        .select('*, clients(business_name)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((d: any) => ({
        ...d,
        client_name: d.clients?.business_name || null,
      })) as MonitoredDevice[];
    },
    enabled: !!tenant?.id,
  });
};

export const useCreateDevice = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (device: Partial<MonitoredDevice>) => {
      const apiKey = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
      const { data, error } = await supabase
        .from('monitored_devices')
        .insert({ ...device, tenant_id: tenant!.id, api_key: apiKey, status: 'pending' } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['monitored-devices'] });
      toast({ title: 'Device Added' });
      notifyByRoles({
        roles: ['admin', 'support_itsm'],
        eventType: 'device_added',
        title: 'New Device Added',
        message: `Device "${data?.device_name}" has been added for monitoring.`,
        module: 'it_operations',
        entityId: data?.id,
        entityType: 'monitored_device',
      });
    },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useUpdateDevice = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MonitoredDevice> & { id: string }) => {
      const { error } = await supabase.from('monitored_devices').update({ ...updates, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['monitored-devices'] }); toast({ title: 'Device Updated' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useDeviceMetrics = (deviceId?: string) => {
  return useQuery({
    queryKey: ['device-metrics', deviceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('device_id', deviceId!)
        .order('recorded_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as MonitoringMetric[];
    },
    enabled: !!deviceId,
  });
};
