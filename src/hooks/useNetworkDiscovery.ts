import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface NetworkScan {
  id: string;
  tenant_id: string;
  ip_range: string;
  scan_type: string;
  status: string;
  devices_found: number;
  devices_added: number;
  started_at: string | null;
  completed_at: string | null;
  results: any[];
  created_by: string | null;
  created_at: string;
}

export interface DiscoveredDevice {
  ip_address: string;
  device_type: string;
  os_type: string | null;
  hostname: string;
  status: string;
  response_time_ms: number;
  mac_address: string;
  scan_method: string;
  already_monitored: boolean;
  selected?: boolean;
}

export const useNetworkScans = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['network-scans', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('network_scans')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as NetworkScan[];
    },
    enabled: !!tenant?.id,
  });
};

export const useRunNetworkScan = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ ip_range, scan_type }: { ip_range: string; scan_type: string }) => {
      const { data: user } = await supabase.auth.getUser();
      
      // Create scan record
      const { data: scan, error: scanErr } = await supabase
        .from('network_scans')
        .insert({
          tenant_id: tenant!.id,
          ip_range,
          scan_type,
          status: 'running',
          started_at: new Date().toISOString(),
          created_by: user.user?.id,
        } as any)
        .select()
        .single();
      if (scanErr) throw scanErr;

      // Invoke scan function
      const { data, error } = await supabase.functions.invoke('network-scan', {
        body: {
          scan_id: scan.id,
          ip_range,
          scan_type,
          tenant_id: tenant!.id,
        },
      });

      if (error) throw new Error(error.message);
      return { scan, results: data };
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['network-scans'] });
      toast({ title: `Scan complete: ${data.results.devices_found} devices found` });
    },
    onError: (e) => {
      toast({ title: 'Scan failed', description: e.message, variant: 'destructive' });
    },
  });
};

export const useAddDiscoveredDevices = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ devices, scanId }: { devices: DiscoveredDevice[]; scanId: string }) => {
      const { data: user } = await supabase.auth.getUser();
      let added = 0;

      for (const device of devices) {
        if (device.already_monitored) continue;
        const apiKey = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
        const { error } = await supabase.from('monitored_devices').insert({
          tenant_id: tenant!.id,
          device_name: device.hostname,
          ip_address: device.ip_address,
          device_type: device.device_type === 'unknown' ? 'server' : device.device_type,
          os_type: device.os_type,
          status: 'pending',
          monitoring_method: device.scan_method === 'snmp' ? 'snmp' : 'agent',
          api_key: apiKey,
          created_by: user.user?.id,
        } as any);
        if (!error) added++;
      }

      // Update scan record
      await supabase.from('network_scans').update({
        devices_added: added,
      } as any).eq('id', scanId);

      return added;
    },
    onSuccess: (added) => {
      qc.invalidateQueries({ queryKey: ['monitored-devices'] });
      qc.invalidateQueries({ queryKey: ['network-scans'] });
      toast({ title: `${added} devices added to monitoring` });
    },
    onError: (e) => {
      toast({ title: 'Error adding devices', description: e.message, variant: 'destructive' });
    },
  });
};
