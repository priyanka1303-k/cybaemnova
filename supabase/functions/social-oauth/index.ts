import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Platform OAuth configs
const PLATFORMS: Record<string, {
  authUrl: string;
  tokenUrl: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  scopes: string;
}> = {
  facebook: {
    authUrl: "https://www.facebook.com/v18.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v18.0/oauth/access_token",
    clientIdEnv: "META_APP_ID",
    clientSecretEnv: "META_APP_SECRET",
    scopes: "pages_manage_posts,pages_read_engagement,ads_management,instagram_content_publish,instagram_basic",
  },
  instagram: {
    authUrl: "https://www.facebook.com/v18.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v18.0/oauth/access_token",
    clientIdEnv: "META_APP_ID",
    clientSecretEnv: "META_APP_SECRET",
    scopes: "instagram_content_publish,instagram_basic,pages_read_engagement,ads_management",
  },
  linkedin: {
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    clientIdEnv: "LINKEDIN_CLIENT_ID",
    clientSecretEnv: "LINKEDIN_CLIENT_SECRET",
    scopes: "r_liteprofile w_member_social rw_ads",
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    // Expected: /social-oauth/initiate or /social-oauth/callback
    const action = pathParts[pathParts.length - 1];

    // ─── INITIATE: Generate OAuth URL ───────────────────────
    if (req.method === "POST" && (action === "social-oauth" || action === "initiate")) {
      const body = await req.json();
      const { platform, account_id, redirect_uri } = body;

      const config = PLATFORMS[platform];
      if (!config) {
        return new Response(JSON.stringify({ error: `Unsupported platform: ${platform}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const clientId = Deno.env.get(config.clientIdEnv);
      if (!clientId) {
        return new Response(JSON.stringify({ error: `OAuth not configured for ${platform}. Missing ${config.clientIdEnv}.` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Encode state with account info
      const state = btoa(JSON.stringify({ provider: platform, account_id, redirect_uri }));

      // Build OAuth URL
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect_uri || `${url.origin}/social-oauth/callback`,
        state,
        response_type: "code",
      });

      if (platform === "linkedin") {
        params.set("scope", config.scopes);
      } else {
        params.set("scope", config.scopes);
      }

      const oauthUrl = `${config.authUrl}?${params.toString()}`;

      return new Response(JSON.stringify({ url: oauthUrl, state }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── CALLBACK: Exchange code for token ──────────────────
    if (action === "callback") {
      const code = url.searchParams.get("code");
      const stateParam = url.searchParams.get("state");
      const error = url.searchParams.get("error");

      if (error) {
        return new Response(JSON.stringify({ error: `OAuth denied: ${error}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!code || !stateParam) {
        return new Response(JSON.stringify({ error: "Missing code or state" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let stateData: { provider: string; account_id?: string; redirect_uri?: string };
      try {
        stateData = JSON.parse(atob(stateParam));
      } catch {
        return new Response(JSON.stringify({ error: "Invalid state parameter" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const config = PLATFORMS[stateData.provider];
      if (!config) {
        return new Response(JSON.stringify({ error: "Unknown provider in state" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const clientId = Deno.env.get(config.clientIdEnv)!;
      const clientSecret = Deno.env.get(config.clientSecretEnv)!;
      const redirectUri = stateData.redirect_uri || `${url.origin}/social-oauth/callback`;

      // Exchange code for token
      let accessToken: string;
      let expiresIn: number | undefined;

      if (stateData.provider === "linkedin") {
        const tokenResp = await fetch(config.tokenUrl, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: redirectUri,
            client_id: clientId,
            client_secret: clientSecret,
          }),
        });
        const tokenData = await tokenResp.json();
        if (!tokenResp.ok) throw new Error(tokenData.error_description || "LinkedIn token exchange failed");
        accessToken = tokenData.access_token;
        expiresIn = tokenData.expires_in;
      } else {
        // Meta (Facebook/Instagram)
        const tokenResp = await fetch(
          `${config.tokenUrl}?client_id=${clientId}&client_secret=${clientSecret}&redirect_uri=${encodeURIComponent(redirectUri)}&code=${code}`
        );
        const tokenData = await tokenResp.json();
        if (tokenData.error) throw new Error(tokenData.error.message || "Meta token exchange failed");
        accessToken = tokenData.access_token;
        expiresIn = tokenData.expires_in;
      }

      // Update account in DB if account_id provided
      if (stateData.account_id) {
        const adminClient = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        const updateData: Record<string, any> = {
          access_token: accessToken,
          connection_status: "connected",
          requires_reconnect: false,
          error_message: null,
          last_token_check: new Date().toISOString(),
        };

        if (expiresIn) {
          updateData.token_expires_at = new Date(Date.now() + expiresIn * 1000).toISOString();
        }

        await adminClient.from("social_accounts").update(updateData).eq("id", stateData.account_id);
      }

      // Return success page that posts message to parent
      const html = `<!DOCTYPE html><html><body><script>
        window.opener?.postMessage({
          type: 'social_oauth_callback',
          provider: '${stateData.provider}',
          account_id: '${stateData.account_id || ''}',
          success: true
        }, '*');
        setTimeout(() => window.close(), 2000);
      </script><p>Connected successfully! This window will close.</p></body></html>`;

      return new Response(html, {
        headers: { "Content-Type": "text/html" },
      });
    }

    // ─── TOKEN EXCHANGE (POST from client) ──────────────────
    if (req.method === "POST" && action === "exchange") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );

      const token = authHeader.replace("Bearer ", "");
      const { data: claimsData, error: authError } = await supabase.auth.getClaims(token);
      if (authError || !claimsData?.claims) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const body = await req.json();
      const { code, platform, account_id, redirect_uri } = body;

      const config = PLATFORMS[platform];
      if (!config) {
        return new Response(JSON.stringify({ error: "Unsupported platform" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const clientId = Deno.env.get(config.clientIdEnv)!;
      const clientSecret = Deno.env.get(config.clientSecretEnv)!;

      let accessToken: string;
      let expiresIn: number | undefined;

      if (platform === "linkedin") {
        const tokenResp = await fetch(config.tokenUrl, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri,
            client_id: clientId,
            client_secret: clientSecret,
          }),
        });
        const tokenData = await tokenResp.json();
        if (!tokenResp.ok) throw new Error(tokenData.error_description || "Token exchange failed");
        accessToken = tokenData.access_token;
        expiresIn = tokenData.expires_in;
      } else {
        const tokenResp = await fetch(
          `${config.tokenUrl}?client_id=${clientId}&client_secret=${clientSecret}&redirect_uri=${encodeURIComponent(redirect_uri)}&code=${code}`
        );
        const tokenData = await tokenResp.json();
        if (tokenData.error) throw new Error(tokenData.error.message || "Token exchange failed");
        accessToken = tokenData.access_token;
        expiresIn = tokenData.expires_in;
      }

      // Update account
      if (account_id) {
        const adminClient = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        const updateData: Record<string, any> = {
          access_token: accessToken,
          connection_status: "connected",
          requires_reconnect: false,
          error_message: null,
          last_token_check: new Date().toISOString(),
        };
        if (expiresIn) {
          updateData.token_expires_at = new Date(Date.now() + expiresIn * 1000).toISOString();
        }

        await adminClient.from("social_accounts").update(updateData).eq("id", account_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Social OAuth error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
