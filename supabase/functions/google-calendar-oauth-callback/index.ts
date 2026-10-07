/**
 * google-calendar-oauth-callback
 * Handles the OAuth2 redirect from Google.
 * Exchanges the auth code for tokens, stores them in google_calendar_connections,
 * then registers a push-notification channel so we receive webhook events.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase    = createClient(supabaseUrl, serviceKey);

  const url   = new URL(req.url);
  const code  = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const err   = url.searchParams.get("error");

  try {
    if (err)          return htmlClose(`Google returned an error: ${err}`);
    if (!code || !state) return htmlClose("Missing code or state parameter.");

    // Validate state
    const { data: stateRow } = await supabase
      .from("ad_oauth_states")
      .select("*")
      .eq("state", state)
      .eq("platform", "google_calendar")
      .maybeSingle();

    if (!stateRow) return htmlClose("Invalid or expired OAuth state. Please try connecting again.");
    if (stateRow.expires_at && new Date(stateRow.expires_at) < new Date()) {
      return htmlClose("OAuth request expired. Please try again.");
    }

    const clientId     = Deno.env.get("GOOGLE_CALENDAR_CLIENT_ID") ||
                         Deno.env.get("GOOGLE_CLIENT_ID") ||
                         Deno.env.get("GOOGLE_ADS_CLIENT_ID") ||
                         "946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com";
    const clientSecret = Deno.env.get("GOOGLE_CALENDAR_CLIENT_SECRET") ||
                         Deno.env.get("GOOGLE_CLIENT_SECRET") ||
                         Deno.env.get("GOOGLE_ADS_CLIENT_SECRET") ||
                         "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";
    const redirectUri  = `${supabaseUrl}/functions/v1/google-calendar-oauth-callback`;

    if (!clientId || !clientSecret) return htmlClose("Google OAuth client not configured on server.");

    // ── Step 1: Exchange authorization code for tokens ──────────────────────
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method:  "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id:     clientId,
        client_secret: clientSecret,
        redirect_uri:  redirectUri,
        grant_type:    "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const t = await tokenRes.text();
      console.error("[gc-oauth-callback] token exchange failed:", t);
      return htmlClose("Failed to exchange authorization code for tokens.");
    }

    const tokens = await tokenRes.json() as {
      access_token:  string;
      refresh_token?: string;
      expires_in:    number;
      scope?:        string;
    };

    if (!tokens.refresh_token) {
      console.warn("[gc-oauth-callback] No refresh_token returned — user may need to revoke access first");
    }

    // ── Step 2: Get Google account email ────────────────────────────────────
    let googleEmail = "Google Calendar Account";
    try {
      const uRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (uRes.ok) {
        const u = await uRes.json();
        googleEmail = u.email || googleEmail;
      }
    } catch (_) { /* ignore */ }

    const expiresAt = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();
    const tenantId  = stateRow.tenant_id;
    const userId    = stateRow.user_id;

    // ── Step 3: Upsert connection record ─────────────────────────────────────
    const { data: connectionRow, error: upsertErr } = await supabase
      .from("google_calendar_connections")
      .upsert({
        tenant_id:        tenantId,
        connected_by:     userId,
        google_email:     googleEmail,
        access_token:     tokens.access_token,
        refresh_token:    tokens.refresh_token || null,
        token_expires_at: expiresAt,
        calendar_id:      "primary",
        status:           "connected",
        updated_at:       new Date().toISOString(),
      }, { onConflict: "tenant_id" })
      .select()
      .single();

    if (upsertErr) {
      console.error("[gc-oauth-callback] upsert error:", upsertErr);
      return htmlClose(`Database error: ${upsertErr.message}`);
    }

    // ── Step 4: Register Google Calendar push notification channel ───────────
    // This means Google will call our webhook instead of us polling
    try {
      const webhookUrl = `${supabaseUrl}/functions/v1/google-calendar-webhook?tenant_id=${tenantId}`;
      const channelId  = crypto.randomUUID();
      // Expiry: 7 days from now (max Google allows is 30 days for calendar)
      const expiration = Date.now() + 7 * 24 * 60 * 60 * 1000;

      const watchRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/watch`,
        {
          method:  "POST",
          headers: {
            Authorization:  `Bearer ${tokens.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id:         channelId,
            type:       "web_hook",
            address:    webhookUrl,
            expiration: expiration.toString(),
            params:     { ttl: "604800" }, // 7 days
          }),
        }
      );

      if (watchRes.ok) {
        const watchData = await watchRes.json();
        console.log("[gc-oauth-callback] Push channel registered:", watchData.id);

        // Store channel so we can stop/renew it later
        await supabase.from("google_calendar_channels").upsert({
          tenant_id:     tenantId,
          connection_id: connectionRow.id,
          channel_id:    channelId,
          resource_id:   watchData.resourceId || null,
          expiration:    new Date(expiration).toISOString(),
          calendar_id:   "primary",
        }, { onConflict: "tenant_id,channel_id" });
      } else {
        const wt = await watchRes.text();
        console.warn("[gc-oauth-callback] Watch registration failed (non-fatal):", wt);
      }
    } catch (watchErr) {
      console.warn("[gc-oauth-callback] Watch registration exception (non-fatal):", watchErr);
    }

    // Cleanup state row
    await supabase.from("ad_oauth_states").delete().eq("state", state);

    console.log("[gc-oauth-callback] Connected successfully for tenant:", tenantId);
    return htmlClose(
      `Google Calendar connected successfully as ${googleEmail}. You can close this window.`,
      true
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("[gc-oauth-callback] Unhandled error:", msg);
    return htmlClose(`Unexpected error: ${msg}`);
  }
});

function htmlClose(message: string, success = false) {
  const color = success ? "#059669" : "#dc2626";
  return new Response(
    `<!doctype html><html><head><title>Google Calendar Connection</title><meta charset="utf-8"/>
<style>body{font-family:system-ui,-apple-system,sans-serif;margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;color:#0f172a}
.card{max-width:420px;padding:32px;border:1px solid #e2e8f0;border-radius:16px;background:#fff;box-shadow:0 4px 24px rgba(0,0,0,.06);text-align:center}
.badge{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:9999px;background:${color}1a;color:${color};margin:0 auto 16px;font-size:28px}
h1{font-size:16px;margin:0 0 6px}p{margin:0;color:#475569;font-size:14px;line-height:1.5}</style></head>
<body><div class="card"><div class="badge">${success ? "✓" : "⚠"}</div>
<h1>${success ? "Google Calendar Connected!" : "Something went wrong"}</h1>
<p>${escapeHtml(message)}</p></div>
<script>try{window.opener&&window.opener.postMessage({type:'google-calendar-oauth',success:${success}},'*');}catch(e){}setTimeout(function(){window.close();},2500);</script>
</body></html>`,
    { headers: { ...corsHeaders, "Content-Type": "text/html" }, status: 200 }
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  );
}
