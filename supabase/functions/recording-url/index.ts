// Issues a short-lived signed URL for a call recording and logs the access.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { recording_id, action = "play", expires_in = 600 } = await req.json();
    if (!recording_id) return new Response(JSON.stringify({ error: "recording_id required" }), { status: 400, headers: corsHeaders });

    const { data: rec, error: recErr } = await supabase
      .from("call_recordings").select("id, tenant_id, storage_path").eq("id", recording_id).maybeSingle();
    if (recErr || !rec) return new Response(JSON.stringify({ error: "Not found or no access" }), { status: 404, headers: corsHeaders });

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: signed, error: sErr } = await admin.storage
      .from("call-recordings").createSignedUrl(rec.storage_path, expires_in);
    if (sErr) return new Response(JSON.stringify({ error: sErr.message }), { status: 500, headers: corsHeaders });

    const { data: u } = await supabase.auth.getUser();
    if (u?.user) {
      await admin.from("recording_access_logs").insert({
        tenant_id: rec.tenant_id, recording_id: rec.id, user_id: u.user.id,
        action, ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
      });
    }
    return new Response(JSON.stringify({ url: signed.signedUrl, expires_in }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders });
  }
});
