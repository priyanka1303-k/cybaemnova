// Returns the logged-in user's SIP extension + PBX WSS URL for the browser dialer.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );

    const token = auth.replace("Bearer ", "");
    const { data: claimsRes, error: userErr } = await supabase.auth.getClaims(token);
    if (userErr || !claimsRes?.claims?.sub) return json({ error: "unauthorized" }, 401);

    const userId = claimsRes.claims.sub;

    // Use service role to bypass RLS for joined lookup (still scoped by user_id)
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: ext, error: extErr } = await admin
      .from("sip_extensions")
      .select("tenant_id, extension, sip_password, display_name, outbound_caller_id, is_active")
      .eq("user_id", userId)
      .maybeSingle();

    if (extErr) return json({ error: extErr.message }, 500);
    if (!ext || !ext.is_active) {
      return json({ error: "no_extension", message: "No active SIP extension assigned." }, 404);
    }

    const { data: pbx } = await admin
      .from("pbx_settings")
      .select("pbx_host, sip_wss_url, sip_domain, enabled")
      .eq("tenant_id", ext.tenant_id)
      .maybeSingle();

    if (!pbx?.enabled || !pbx.sip_wss_url) {
      return json({ error: "pbx_disabled", message: "PBX not configured for this tenant." }, 404);
    }

    return json({
      extension: ext.extension,
      password: ext.sip_password,
      display_name: ext.display_name,
      outbound_caller_id: ext.outbound_caller_id,
      sip_wss_url: pbx.sip_wss_url,
      sip_domain: pbx.sip_domain ?? pbx.pbx_host,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "unknown" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
