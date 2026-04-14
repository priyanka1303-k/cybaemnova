import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface TestResult {
  connected: boolean;
  can_post: boolean;
  can_run_ads: boolean;
  permissions: Record<string, boolean>;
  error?: string;
}

async function testFacebook(token: string): Promise<TestResult> {
  const result: TestResult = { connected: false, can_post: false, can_run_ads: false, permissions: {} };
  try {
    const meResp = await fetch(`https://graph.facebook.com/v18.0/me?access_token=${token}`);
    const me = await meResp.json();
    if (!meResp.ok) throw new Error(me.error?.message || "Token invalid");
    result.connected = true;

    // Check permissions
    const permResp = await fetch(`https://graph.facebook.com/v18.0/me/permissions?access_token=${token}`);
    const permData = await permResp.json();
    if (permData.data) {
      for (const p of permData.data) {
        result.permissions[p.permission] = p.status === "granted";
      }
      result.can_post = result.permissions["pages_manage_posts"] || result.permissions["publish_to_groups"] || false;
      result.can_run_ads = result.permissions["ads_management"] || false;
    }
  } catch (err: any) {
    result.error = err.message;
  }
  return result;
}

async function testInstagram(token: string): Promise<TestResult> {
  const result: TestResult = { connected: false, can_post: false, can_run_ads: false, permissions: {} };
  try {
    const resp = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name&access_token=${token}`);
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || "Token invalid");
    result.connected = true;

    const permResp = await fetch(`https://graph.facebook.com/v18.0/me/permissions?access_token=${token}`);
    const permData = await permResp.json();
    if (permData.data) {
      for (const p of permData.data) {
        result.permissions[p.permission] = p.status === "granted";
      }
      result.can_post = result.permissions["instagram_content_publish"] || result.permissions["instagram_basic"] || false;
      result.can_run_ads = result.permissions["ads_management"] || false;
    }
  } catch (err: any) {
    result.error = err.message;
  }
  return result;
}

async function testLinkedIn(token: string): Promise<TestResult> {
  const result: TestResult = { connected: false, can_post: false, can_run_ads: false, permissions: {} };
  try {
    const resp = await fetch("https://api.linkedin.com/v2/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) {
      const body = await resp.text();
      throw new Error(body || "Token invalid");
    }
    await resp.json();
    result.connected = true;
    result.can_post = true; // LinkedIn basic profile token implies share access
    result.permissions["w_member_social"] = true;

    // Check ads access
    try {
      const adsResp = await fetch("https://api.linkedin.com/v2/adAccountsV2?q=search&count=1", {
        headers: { Authorization: `Bearer ${token}` },
      });
      result.can_run_ads = adsResp.ok;
      result.permissions["rw_ads"] = adsResp.ok;
    } catch {
      result.can_run_ads = false;
    }
  } catch (err: any) {
    result.error = err.message;
  }
  return result;
}

async function testTwitter(token: string): Promise<TestResult> {
  const result: TestResult = { connected: false, can_post: false, can_run_ads: false, permissions: {} };
  try {
    const resp = await fetch("https://api.x.com/2/users/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || data.title || "Token invalid");
    result.connected = true;
    result.can_post = true;
    result.permissions["tweet.write"] = true;
    result.permissions["tweet.read"] = true;
  } catch (err: any) {
    result.error = err.message;
  }
  return result;
}

async function testYouTube(token: string): Promise<TestResult> {
  const result: TestResult = { connected: false, can_post: false, can_run_ads: false, permissions: {} };
  try {
    const resp = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || "Token invalid");
    result.connected = true;
    result.can_post = true;
    result.permissions["youtube.upload"] = true;
  } catch (err: any) {
    result.error = err.message;
  }
  return result;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();

    // ─── CRON: Validate all accounts ─────────────────────────
    if (body.validate_all) {
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { data: allAccounts, error: fetchErr } = await adminClient
        .from("social_accounts")
        .select("*")
        .is("deleted_at", null);

      if (fetchErr) throw fetchErr;

      let validated = 0;
      let errors = 0;

      for (const account of (allAccounts || [])) {
        if (!account.access_token) continue;

        let testResult: TestResult;
        switch (account.platform) {
          case "facebook": testResult = await testFacebook(account.access_token); break;
          case "instagram": testResult = await testInstagram(account.access_token); break;
          case "linkedin": testResult = await testLinkedIn(account.access_token); break;
          case "twitter": testResult = await testTwitter(account.access_token); break;
          case "youtube": testResult = await testYouTube(account.access_token); break;
          default: continue;
        }

        let newStatus = "not_connected";
        let requiresReconnect = false;
        if (testResult.connected) {
          if (account.token_expires_at && new Date(account.token_expires_at) < new Date()) {
            newStatus = "expired";
            requiresReconnect = true;
          } else {
            newStatus = "connected";
          }
        } else {
          if (testResult.error?.toLowerCase().includes("expired") || testResult.error?.toLowerCase().includes("session")) {
            newStatus = "expired";
            requiresReconnect = true;
          } else {
            newStatus = "error";
          }
          errors++;
        }

        await adminClient.from("social_accounts").update({
          connection_status: newStatus,
          can_post: testResult.can_post,
          can_run_ads: testResult.can_run_ads,
          permissions: testResult.permissions,
          requires_reconnect: requiresReconnect,
          error_message: testResult.error || null,
          last_token_check: new Date().toISOString(),
        }).eq("id", account.id);

        validated++;
      }

      return new Response(JSON.stringify({ success: true, validated, errors }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── SINGLE ACCOUNT TEST (authenticated) ─────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { account_id } = body;

    if (!account_id) {
      return new Response(JSON.stringify({ error: "account_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch account (user-scoped via RLS)
    const { data: account, error: fetchErr } = await supabase
      .from("social_accounts")
      .select("*")
      .eq("id", account_id)
      .single();

    if (fetchErr || !account) {
      return new Response(JSON.stringify({ error: "Account not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const accessToken = account.access_token;

    // If no token stored, mark as not connected
    if (!accessToken) {
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      await adminClient.from("social_accounts").update({
        connection_status: "not_connected",
        error_message: "No access token configured",
        can_post: false,
        can_run_ads: false,
        last_token_check: new Date().toISOString(),
      }).eq("id", account_id);

      return new Response(JSON.stringify({
        success: false,
        status: "not_connected",
        error: "No access token configured. Please add your platform API token.",
        can_post: false,
        can_run_ads: false,
        permissions: {},
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Run platform-specific test
    let testResult: TestResult;
    switch (account.platform) {
      case "facebook":
        testResult = await testFacebook(accessToken);
        break;
      case "instagram":
        testResult = await testInstagram(accessToken);
        break;
      case "linkedin":
        testResult = await testLinkedIn(accessToken);
        break;
      case "twitter":
        testResult = await testTwitter(accessToken);
        break;
      case "youtube":
        testResult = await testYouTube(accessToken);
        break;
      default:
        testResult = { connected: false, can_post: false, can_run_ads: false, permissions: {}, error: `Unsupported platform: ${account.platform}` };
    }

    // Determine status
    let newStatus = "not_connected";
    let requiresReconnect = false;
    if (testResult.connected) {
      // Check if token is near expiry
      if (account.token_expires_at && new Date(account.token_expires_at) < new Date()) {
        newStatus = "expired";
        requiresReconnect = true;
      } else {
        newStatus = "connected";
      }
    } else {
      // Determine if expired vs error
      if (testResult.error?.toLowerCase().includes("expired") || testResult.error?.toLowerCase().includes("session")) {
        newStatus = "expired";
        requiresReconnect = true;
      } else {
        newStatus = "error";
      }
    }

    // Update account in DB
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    await adminClient.from("social_accounts").update({
      connection_status: newStatus,
      can_post: testResult.can_post,
      can_run_ads: testResult.can_run_ads,
      permissions: testResult.permissions,
      requires_reconnect: requiresReconnect,
      error_message: testResult.error || null,
      last_token_check: new Date().toISOString(),
    }).eq("id", account_id);

    return new Response(JSON.stringify({
      success: testResult.connected,
      status: newStatus,
      can_post: testResult.can_post,
      can_run_ads: testResult.can_run_ads,
      permissions: testResult.permissions,
      requires_reconnect: requiresReconnect,
      error: testResult.error || null,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Social account test error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
