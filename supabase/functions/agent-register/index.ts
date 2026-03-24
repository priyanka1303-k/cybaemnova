import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key, x-tenant-id',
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

    const url = new URL(req.url);
    const path = url.pathname.split('/').pop();

    // POST /agent-register - Auto register device
    if (req.method === 'POST' && (!path || path === 'agent-register')) {
      const body = await req.json();
      const { hostname, mac_address, os_name, os_version, ip_address, device_type, agent_version, tenant_api_key } = body;

      if (!hostname || !tenant_api_key) {
        return new Response(JSON.stringify({ error: 'hostname and tenant_api_key required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Validate tenant API key - look up tenant
      const { data: tenant, error: tenantErr } = await supabase
        .from('tenants')
        .select('id')
        .eq('id', tenant_api_key)
        .maybeSingle();

      if (tenantErr || !tenant) {
        return new Response(JSON.stringify({ error: 'Invalid tenant API key' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Check if device already registered by MAC or hostname
      let existingDevice = null;
      if (mac_address) {
        const { data } = await supabase
          .from('monitored_devices')
          .select('id, api_key')
          .eq('tenant_id', tenant.id)
          .eq('mac_address', mac_address)
          .is('deleted_at', null)
          .maybeSingle();
        existingDevice = data;
      }

      if (!existingDevice) {
        const { data } = await supabase
          .from('monitored_devices')
          .select('id, api_key')
          .eq('tenant_id', tenant.id)
          .eq('hostname', hostname)
          .is('deleted_at', null)
          .maybeSingle();
        existingDevice = data;
      }

      if (existingDevice) {
        // Update existing device
        await supabase.from('monitored_devices').update({
          hostname,
          mac_address: mac_address || null,
          os_type: os_name || null,
          os_version: os_version || null,
          ip_address: ip_address || null,
          agent_version: agent_version || null,
          status: 'online',
          last_metric_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }).eq('id', existingDevice.id);

        // Upsert installation record
        await supabase.from('agent_installations').upsert({
          device_id: existingDevice.id,
          tenant_id: tenant.id,
          agent_version: agent_version || null,
          hostname,
          mac_address: mac_address || null,
          os_name: os_name || null,
          os_version: os_version || null,
          install_method: 'auto',
          last_heartbeat_at: new Date().toISOString(),
          status: 'active',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'device_id' });

        return new Response(JSON.stringify({
          success: true,
          device_id: existingDevice.id,
          api_key: existingDevice.api_key,
          message: 'Device reconnected',
        }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Generate new API key
      const apiKey = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');

      // Create new device
      const { data: newDevice, error: createErr } = await supabase
        .from('monitored_devices')
        .insert({
          tenant_id: tenant.id,
          device_name: hostname,
          hostname,
          mac_address: mac_address || null,
          ip_address: ip_address || null,
          device_type: device_type || 'server',
          os_type: os_name || null,
          os_version: os_version || null,
          agent_version: agent_version || null,
          status: 'online',
          monitoring_method: 'agent',
          api_key: apiKey,
          auto_registered: true,
          last_metric_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      if (createErr) {
        return new Response(JSON.stringify({ error: createErr.message }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Create installation record
      await supabase.from('agent_installations').insert({
        device_id: newDevice.id,
        tenant_id: tenant.id,
        agent_version: agent_version || null,
        hostname,
        mac_address: mac_address || null,
        os_name: os_name || null,
        os_version: os_version || null,
        install_method: 'auto',
        last_heartbeat_at: new Date().toISOString(),
        status: 'active',
      });

      return new Response(JSON.stringify({
        success: true,
        device_id: newDevice.id,
        api_key: apiKey,
        message: 'Device registered successfully',
      }), {
        status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // GET /agent-register?action=version - Check for updates
    if (req.method === 'GET') {
      const action = url.searchParams.get('action');

      if (action === 'version') {
        const { data: latest } = await supabase
          .from('agent_versions')
          .select('*')
          .eq('is_latest', true)
          .maybeSingle();

        return new Response(JSON.stringify({
          latest_version: latest?.version || '1.0.0',
          download_url_linux: latest?.download_url_linux || null,
          download_url_windows: latest?.download_url_windows || null,
          changelog: latest?.changelog || null,
          min_required_version: latest?.min_required_version || null,
        }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Heartbeat
      const deviceId = url.searchParams.get('device_id');
      const apiKey = url.searchParams.get('api_key');

      if (deviceId && apiKey) {
        const { data: device } = await supabase
          .from('monitored_devices')
          .select('id')
          .eq('id', deviceId)
          .eq('api_key', apiKey)
          .is('deleted_at', null)
          .maybeSingle();

        if (device) {
          await supabase.from('monitored_devices').update({
            status: 'online',
            last_metric_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }).eq('id', device.id);

          await supabase.from('agent_installations').update({
            last_heartbeat_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }).eq('device_id', device.id);

          // Check for updates
          const agentVer = url.searchParams.get('agent_version');
          const { data: latest } = await supabase
            .from('agent_versions')
            .select('version, download_url_linux, download_url_windows')
            .eq('is_latest', true)
            .maybeSingle();

          const updateAvailable = latest && agentVer && latest.version !== agentVer;

          return new Response(JSON.stringify({
            status: 'ok',
            update_available: !!updateAvailable,
            latest_version: latest?.version || null,
            download_url_linux: updateAvailable ? latest.download_url_linux : null,
            download_url_windows: updateAvailable ? latest.download_url_windows : null,
          }), {
            status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }
    }

    return new Response(JSON.stringify({ error: 'Invalid request' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
