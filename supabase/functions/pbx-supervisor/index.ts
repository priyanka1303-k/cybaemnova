// Supervisor PBX control: forwards whisper / barge / spy / transfer / hangup
// commands to the on-prem AMI bridge (HTTPS POST), and logs the action.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: userData, error: userErr } = await supabase.auth.getUser(auth.replace("Bearer ", ""));
    if (userErr || !userData?.user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    const userId = userData.user.id;

    const { action, target_extension, target_call_id, transfer_to, queue_id } = await req.json();
    const allowed = ["whisper", "barge", "spy", "transfer_blind", "transfer_attended", "hangup", "queue_pause", "queue_unpause"];
    if (!allowed.includes(action)) {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: corsHeaders });
    }

    // Fetch tenant + supervisor role
    const { data: profile } = await supabase
      .from("profiles").select("tenant_id, role").eq("id", userId).maybeSingle();
    if (!profile?.tenant_id) {
      return new Response(JSON.stringify({ error: "No tenant" }), { status: 403, headers: corsHeaders });
    }
    const supervisorRoles = ["admin", "tenant_admin", "founder", "super_admin", "sales_manager", "branch_manager", "support_itsm"];
    if (!supervisorRoles.includes(profile.role)) {
      return new Response(JSON.stringify({ error: "Supervisor role required" }), { status: 403, headers: corsHeaders });
    }

    // Look up tenant PBX config
    const { data: pbx } = await supabase
      .from("pbx_settings").select("ami_bridge_url, ami_bridge_secret").eq("tenant_id", profile.tenant_id).maybeSingle();

    let result = "queued";
    if (pbx?.ami_bridge_url) {
      try {
        const r = await fetch(`${pbx.ami_bridge_url}/supervisor`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Bridge-Secret": pbx.ami_bridge_secret ?? "" },
          body: JSON.stringify({ action, target_extension, target_call_id, transfer_to, queue_id }),
        });
        result = r.ok ? "sent" : `bridge_error_${r.status}`;
      } catch (e) {
        result = `bridge_unreachable: ${String(e).slice(0, 120)}`;
      }
    } else {
      result = "no_bridge_configured";
    }

    await supabase.from("supervisor_actions").insert({
      tenant_id: profile.tenant_id,
      supervisor_id: userId,
      action,
      target_extension: target_extension ?? null,
      target_call_id: target_call_id ?? null,
      payload: { transfer_to, queue_id },
      result,
    });

    return new Response(JSON.stringify({ ok: true, result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders });
  }
});
