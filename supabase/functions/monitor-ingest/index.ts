import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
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
    const { device_id, api_key, cpu, ram, disk, uptime_hours, extra_metrics } = body;

    if (!device_id) {
      return new Response(JSON.stringify({ error: 'device_id required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Validate API key
    const { data: device, error: devErr } = await supabase
      .from('monitored_devices')
      .select('id, tenant_id, threshold_cpu, threshold_ram, threshold_disk')
      .eq('id', device_id)
      .eq('api_key', api_key || '')
      .is('deleted_at', null)
      .maybeSingle();

    if (devErr || !device) {
      return new Response(JSON.stringify({ error: 'Invalid device_id or api_key' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Insert metric
    await supabase.from('monitoring_metrics').insert({
      device_id: device.id,
      tenant_id: device.tenant_id,
      cpu_usage: cpu ?? null,
      ram_usage: ram ?? null,
      disk_usage: disk ?? null,
      uptime_hours: uptime_hours ?? null,
      extra_metrics: extra_metrics ?? null,
    });

    // Update device last metrics
    await supabase.from('monitored_devices').update({
      last_metric_at: new Date().toISOString(),
      last_cpu: cpu ?? null,
      last_ram: ram ?? null,
      last_disk: disk ?? null,
      last_uptime_hours: uptime_hours ?? null,
      status: 'online',
      updated_at: new Date().toISOString(),
    }).eq('id', device.id);

    // Check thresholds and create alerts
    const alerts: { title: string; severity: string; description: string }[] = [];

    if (cpu != null && cpu > (device.threshold_cpu || 90)) {
      alerts.push({ title: `High CPU on ${device_id}`, severity: cpu > 95 ? 'critical' : 'high', description: `CPU usage at ${cpu}% (threshold: ${device.threshold_cpu}%)` });
    }
    if (ram != null && ram > (device.threshold_ram || 85)) {
      alerts.push({ title: `High RAM on ${device_id}`, severity: ram > 95 ? 'critical' : 'high', description: `RAM usage at ${ram}% (threshold: ${device.threshold_ram}%)` });
    }
    if (disk != null && disk > (device.threshold_disk || 85)) {
      alerts.push({ title: `High Disk on ${device_id}`, severity: disk > 95 ? 'critical' : 'high', description: `Disk usage at ${disk}% (threshold: ${device.threshold_disk}%)` });
    }

    for (const alert of alerts) {
      await supabase.from('it_alerts').insert({
        tenant_id: device.tenant_id,
        alert_type: 'threshold_breach',
        severity: alert.severity,
        status: 'active',
        title: alert.title,
        description: alert.description,
        source_type: 'monitored_device',
        source_id: device.id,
      });
    }

    return new Response(JSON.stringify({ success: true, alerts_generated: alerts.length }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
