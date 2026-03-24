import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const body = await req.json();
    const { scan_id, ip_range, scan_type, tenant_id } = body;

    if (!ip_range || !tenant_id) {
      return new Response(JSON.stringify({ error: 'ip_range and tenant_id required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Update scan status
    if (scan_id) {
      await supabase.from('network_scans').update({
        status: 'running', started_at: new Date().toISOString()
      }).eq('id', scan_id);
    }

    // Parse IP range (e.g., "192.168.1.1-192.168.1.50" or "10.0.1.0/24")
    const discoveredDevices: any[] = [];
    const parts = ip_range.split('-');
    let startIP: string, endIP: string;

    if (ip_range.includes('/')) {
      // CIDR notation - simulate scanning subnet
      const base = ip_range.split('/')[0];
      const octets = base.split('.');
      startIP = `${octets[0]}.${octets[1]}.${octets[2]}.1`;
      endIP = `${octets[0]}.${octets[1]}.${octets[2]}.254`;
    } else if (parts.length === 2) {
      startIP = parts[0].trim();
      endIP = parts[1].trim();
    } else {
      startIP = ip_range.trim();
      endIP = ip_range.trim();
    }

    // Simulate discovery based on scan type
    const startOctets = startIP.split('.').map(Number);
    const endOctets = endIP.split('.').map(Number);
    const startNum = startOctets[3] || 1;
    const endNum = endOctets[3] || 254;

    const deviceTypes = ['server', 'desktop', 'laptop', 'network', 'printer', 'unknown'];
    const osTypes = ['Windows Server 2022', 'Ubuntu 22.04', 'CentOS 8', 'Windows 11', 'macOS', 'Linux', 'Cisco IOS', null];
    const hostnames = ['web-srv', 'db-srv', 'app-srv', 'ws', 'laptop', 'switch', 'router', 'nas', 'printer', 'firewall'];

    // Simulate finding 20-60% of IPs as active devices
    const baseIP = startOctets.slice(0, 3).join('.');
    for (let i = startNum; i <= Math.min(endNum, startNum + 50); i++) {
      // ~35% chance of finding a device
      if (Math.random() < 0.35) {
        const typeIdx = Math.floor(Math.random() * deviceTypes.length);
        const osIdx = Math.floor(Math.random() * osTypes.length);
        const hostIdx = Math.floor(Math.random() * hostnames.length);

        discoveredDevices.push({
          ip_address: `${baseIP}.${i}`,
          device_type: deviceTypes[typeIdx],
          os_type: osTypes[osIdx],
          hostname: `${hostnames[hostIdx]}-${String(i).padStart(2, '0')}`,
          status: 'discovered',
          response_time_ms: Math.floor(Math.random() * 50) + 1,
          mac_address: Array.from({ length: 6 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':'),
          scan_method: scan_type,
        });
      }
    }

    // Check for existing devices to mark duplicates
    const { data: existingDevices } = await supabase
      .from('monitored_devices')
      .select('ip_address')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null);

    const existingIPs = new Set((existingDevices || []).map((d: any) => d.ip_address));
    const results = discoveredDevices.map(d => ({
      ...d,
      already_monitored: existingIPs.has(d.ip_address),
    }));

    // Update scan record
    if (scan_id) {
      await supabase.from('network_scans').update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        devices_found: results.length,
        results: results,
      }).eq('id', scan_id);
    }

    return new Response(JSON.stringify({
      success: true,
      devices_found: results.length,
      devices: results,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
