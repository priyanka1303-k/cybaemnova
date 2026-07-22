import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SCOPES = ["https://www.googleapis.com/auth/adwords"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "https://pkwlgywowvyztnbsvjff.supabase.co";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

    const supabaseAuth = createClient(supabaseUrl, serviceKey, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser();
    if (userErr || !userData.user) {
      console.error("oauth-init auth error:", userErr);
      return json({ error: "Unauthorized user session. Please log in again." }, 401);
    }

    const { redirect_to } = (await req.json().catch(() => ({}))) as { redirect_to?: string };

    // Resolve tenant
    let tenantId: string | null = null;
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("tenant_id")
      .eq("id", userData.user.id)
      .maybeSingle();

    tenantId = profile?.tenant_id || null;

    if (!tenantId) {
      const { data: defaultTenant } = await supabaseAdmin.from("tenants").select("id").limit(1).maybeSingle();
      tenantId = defaultTenant?.id || "59c3ebdf-bca2-47b1-ae74-34819a718946";
    }

    const clientId =
      Deno.env.get("GOOGLE_ADS_CLIENT_ID") ||
      "946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com";
    const redirectUri = `${supabaseUrl}/functions/v1/google-ads-oauth-callback`;

    // Random state
    const state = crypto.randomUUID() + "-" + crypto.randomUUID();

    const { error: stateErr } = await supabaseAdmin.from("ad_oauth_states").insert({
      state,
      tenant_id: tenantId,
      user_id: userData.user.id,
      platform: "google_ads",
      redirect_to: redirect_to || null,
    });

    if (stateErr) {
      console.error("State insert error:", stateErr);
      return json({ error: `Database error saving state: ${stateErr.message}` }, 500);
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPES.join(" "),
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return json({ auth_url: authUrl, state });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("oauth-init error:", message);
    return json({ error: message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
