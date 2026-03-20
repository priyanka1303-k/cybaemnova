import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();
    const { tenant_id, asset_id, server_id, cpu, ram, disk, status, payload } = body;

    if (!tenant_id) {
      return new Response(JSON.stringify({ error: "tenant_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Insert monitoring log
    const { error: logError } = await supabase.from("monitoring_logs").insert({
      tenant_id,
      asset_id: asset_id || null,
      server_id: server_id || null,
      cpu_usage: cpu || 0,
      ram_usage: ram || 0,
      disk_usage: disk || 0,
      status: status || "healthy",
      payload: payload || {},
    });

    if (logError) throw logError;

    // Update server monitor if server_id provided
    if (server_id) {
      await supabase.from("it_server_monitors").update({
        cpu_usage: cpu || 0,
        ram_usage: ram || 0,
        disk_usage: disk || 0,
        status: status || "healthy",
        last_checked_at: new Date().toISOString(),
      }).eq("id", server_id);
    }

    // Generate alerts based on thresholds
    const alerts: any[] = [];
    if (cpu > 90) {
      alerts.push({
        tenant_id, alert_type: "high_cpu", severity: "critical", status: "active",
        title: `High CPU Usage: ${cpu}%`, description: `CPU usage exceeded 90% threshold`,
        source_type: "server", source_id: server_id, asset_id,
      });
    }
    if (disk > 85) {
      alerts.push({
        tenant_id, alert_type: "high_disk", severity: "high", status: "active",
        title: `High Disk Usage: ${disk}%`, description: `Disk usage exceeded 85% threshold`,
        source_type: "server", source_id: server_id, asset_id,
      });
    }
    if (status === "offline" || status === "critical") {
      alerts.push({
        tenant_id, alert_type: "server_down", severity: "critical", status: "active",
        title: `Server Down`, description: `Server reported status: ${status}`,
        source_type: "server", source_id: server_id, asset_id,
      });
    }

    if (alerts.length > 0) {
      await supabase.from("it_alerts").insert(alerts);
    }

    return new Response(JSON.stringify({ success: true, alerts_generated: alerts.length }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
