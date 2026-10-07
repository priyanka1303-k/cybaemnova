/**
 * google-calendar-oauth-init
 * Generates the Google OAuth2 authorization URL for Calendar API access.
 * Called by the frontend when an admin clicks "Connect Google Calendar".
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Minimum scopes needed to read Calendar events (appointment bookings)
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events.readonly",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
  "openid",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authenticate the calling CRM user
    const supabaseAuth  = createClient(supabaseUrl, serviceKey, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser();
    if (userErr || !userData.user) {
      return json({ error: "Unauthorized. Please log in first." }, 401);
    }

    // Resolve tenant_id from profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("tenant_id")
      .eq("id", userData.user.id)
      .maybeSingle();

    let tenantId = profile?.tenant_id;
    if (!tenantId) {
      const { data: defaultTenant } = await supabaseAdmin
        .from("tenants").select("id").limit(1).maybeSingle();
      tenantId = defaultTenant?.id;
    }
    if (!tenantId) return json({ error: "No tenant found for this user." }, 400);

    const clientId   = Deno.env.get("GOOGLE_CALENDAR_CLIENT_ID") ||
                       Deno.env.get("GOOGLE_ADS_CLIENT_ID") ||
                       "946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com";
    const redirectUri = `${supabaseUrl}/functions/v1/google-calendar-oauth-callback`;

    // CSRF-safe random state stored in DB
    const state = crypto.randomUUID() + "-" + crypto.randomUUID();

    const { error: stateErr } = await supabaseAdmin
      .from("ad_oauth_states")
      .insert({
        state,
        tenant_id: tenantId,
        user_id:   userData.user.id,
        platform:  "google_calendar",
        redirect_to: null,
      });

    if (stateErr) {
      console.error("State insert error:", stateErr);
      return json({ error: `DB error saving state: ${stateErr.message}` }, 500);
    }

    const params = new URLSearchParams({
      client_id:              clientId,
      redirect_uri:           redirectUri,
      response_type:          "code",
      scope:                  SCOPES.join(" "),
      access_type:            "offline",
      prompt:                 "consent",
      include_granted_scopes: "true",
      state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    console.log("[google-calendar-oauth-init] Auth URL generated for tenant:", tenantId);
    return json({ auth_url: authUrl, state });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("[google-calendar-oauth-init] Error:", msg);
    return json({ error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
