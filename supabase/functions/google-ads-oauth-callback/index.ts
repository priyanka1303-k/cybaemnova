import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const err = url.searchParams.get("error");

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    if (err) return htmlClose(`Google returned an error: ${err}`);
    if (!code || !state) return htmlClose("Missing code or state.");

    const { data: stateRow } = await supabase.from("ad_oauth_states").select("*").eq("state", state).maybeSingle();

    if (!stateRow) return htmlClose("Invalid or expired state.");
    if (new Date(stateRow.expires_at) < new Date()) {
      return htmlClose("OAuth request expired. Please try again.");
    }

    // Exchange code for tokens
    const clientId =
      Deno.env.get("GOOGLE_ADS_CLIENT_ID") ||
      "946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com";
    const clientSecret = Deno.env.get("GOOGLE_ADS_CLIENT_SECRET") || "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";

    if (!clientId || !clientSecret) return htmlClose("OAuth client not configured.");

    const redirectUri = `${Deno.env.get("SUPABASE_URL")}/functions/v1/google-ads-oauth-callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const t = await tokenRes.text();
      console.error("token exchange failed", t);
      return htmlClose("Failed to exchange code for tokens.");
    }

    const tokens = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      scope?: string;
      token_type?: string;
    };

    // Fetch profile email for display_name
    let email = "Google Ads Account";
    try {
      const uRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (uRes.ok) {
        const u = await uRes.json();
        email = u.email || email;
      }
    } catch (_) {
      /* ignore */
    }

    const expiresAt = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();

    // Upsert connection
    const { error: upsertErr } = await supabase.from("ad_platform_connections").upsert(
      {
        tenant_id: stateRow.tenant_id,
        platform: "google_ads",
        display_name: email,
        external_account_id: email,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || null,
        token_expires_at: expiresAt,
        scopes: tokens.scope ? tokens.scope.split(" ") : ["https://www.googleapis.com/auth/adwords"],
        status: "connected",
        connected_by: stateRow.user_id,
        last_sync_at: new Date().toISOString(),
        last_sync_status: "success",
        last_sync_error: null,
      },
      { onConflict: "tenant_id,platform,external_account_id" },
    );

    if (upsertErr) {
      // If upsert with onConflict fails due to missing constraint, fallback to update-or-insert
      const { data: existing } = await supabase
        .from("ad_platform_connections")
        .select("id")
        .eq("tenant_id", stateRow.tenant_id)
        .eq("platform", "google_ads")
        .eq("external_account_id", email)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("ad_platform_connections")
          .update({
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || undefined,
            token_expires_at: expiresAt,
            status: "connected",
            last_sync_at: new Date().toISOString(),
            last_sync_status: "success",
          })
          .eq("id", existing.id);
      } else {
        await supabase.from("ad_platform_connections").insert({
          tenant_id: stateRow.tenant_id,
          platform: "google_ads",
          display_name: email,
          external_account_id: email,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || null,
          token_expires_at: expiresAt,
          scopes: ["https://www.googleapis.com/auth/adwords"],
          status: "connected",
          connected_by: stateRow.user_id,
        });
      }
    }

    // Cleanup state
    await supabase.from("ad_oauth_states").delete().eq("state", state);

    return htmlClose("Google Ads connected successfully. You can close this window.", true);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    console.error("oauth-callback error:", message);
    return htmlClose(`Error: ${message}`);
  }
});

function htmlClose(message: string, success = false) {
  const color = success ? "#059669" : "#dc2626";
  return new Response(
    `<!doctype html><html><head><title>Google Ads Connection</title><meta charset="utf-8"/>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;color:#0f172a}
.card{max-width:420px;padding:32px;border:1px solid #e2e8f0;border-radius:16px;background:#fff;box-shadow:0 4px 24px rgba(0,0,0,.06);text-align:center}
.badge{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:9999px;background:${color}1a;color:${color};margin:0 auto 16px;font-size:28px}
h1{font-size:16px;margin:0 0 6px;color:#0f172a}p{margin:0;color:#475569;font-size:14px;line-height:1.5}</style></head>
<body><div class="card"><div class="badge">${success ? "✓" : "⚠"}</div>
<h1>${success ? "Connected" : "Something went wrong"}</h1><p>${escapeHtml(message)}</p></div>
<script>try{window.opener&&window.opener.postMessage({type:'google-ads-oauth',success:${success}},'*');}catch(e){}setTimeout(function(){window.close();},2500);</script>
</body></html>`,
    { headers: { ...corsHeaders, "Content-Type": "text/html" }, status: 200 },
  );
}

function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}
