import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['it-alerts'] }); toast({ title: 'Alert Acknowledged' }); },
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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['it-alerts'] }); toast({ title: 'Alert Resolved' }); },
  });
};
