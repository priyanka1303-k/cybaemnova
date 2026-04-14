import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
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

    const body = await req.json();
    const { action } = body;

    // ── Publish to platform ──
    if (action === "publish") {
      const { post_id, platform, content, media_urls, account_id } = body;

      // Get account credentials
      let accessToken = null;
      if (account_id) {
        const { data: account } = await supabase
          .from("social_accounts")
          .select("access_token, platform_account_id")
          .eq("id", account_id)
          .single();
        accessToken = account?.access_token;
      }

      let publishResult: any = { success: false, error: "Platform not configured" };

      try {
        switch (platform) {
          case "facebook": {
            if (!accessToken) throw new Error("Facebook access token not configured. Connect your account first.");
            const pageId = body.page_id || "me";
            const fbUrl = `https://graph.facebook.com/v18.0/${pageId}/feed`;
            const fbBody: any = { message: content, access_token: accessToken };
            if (media_urls?.length) {
              // For photo posts
              const photoUrl = `https://graph.facebook.com/v18.0/${pageId}/photos`;
              const photoResp = await fetch(photoUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: media_urls[0], caption: content, access_token: accessToken }),
              });
              const photoData = await photoResp.json();
              if (!photoResp.ok) throw new Error(photoData.error?.message || "Facebook photo post failed");
              publishResult = { success: true, platform_post_id: photoData.id, platform: "facebook" };
            } else {
              const resp = await fetch(fbUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(fbBody),
              });
              const data = await resp.json();
              if (!resp.ok) throw new Error(data.error?.message || "Facebook post failed");
              publishResult = { success: true, platform_post_id: data.id, platform: "facebook" };
            }
            break;
          }
          case "instagram": {
            if (!accessToken) throw new Error("Instagram access token not configured. Connect your account first.");
            const igUserId = body.ig_user_id;
            if (!media_urls?.length) throw new Error("Instagram requires at least one image/video");
            // Step 1: Create media container
            const containerResp = await fetch(`https://graph.facebook.com/v18.0/${igUserId}/media`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                image_url: media_urls[0],
                caption: content,
                access_token: accessToken,
              }),
            });
            const containerData = await containerResp.json();
            if (!containerResp.ok) throw new Error(containerData.error?.message || "Instagram container creation failed");
            // Step 2: Publish
            const publishResp = await fetch(`https://graph.facebook.com/v18.0/${igUserId}/media_publish`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                creation_id: containerData.id,
                access_token: accessToken,
              }),
            });
            const publishData = await publishResp.json();
            if (!publishResp.ok) throw new Error(publishData.error?.message || "Instagram publish failed");
            publishResult = { success: true, platform_post_id: publishData.id, platform: "instagram" };
            break;
          }
          case "linkedin": {
            if (!accessToken) throw new Error("LinkedIn access token not configured. Connect your account first.");
            const authorUrn = body.author_urn || `urn:li:person:${body.linkedin_person_id}`;
            const linkedinBody: any = {
              author: authorUrn,
              lifecycleState: "PUBLISHED",
              specificContent: {
                "com.linkedin.ugc.ShareContent": {
                  shareCommentary: { text: content },
                  shareMediaCategory: media_urls?.length ? "IMAGE" : "NONE",
                },
              },
              visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
            };
            const liResp = await fetch("https://api.linkedin.com/v2/ugcPosts", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
                "X-Restli-Protocol-Version": "2.0.0",
              },
              body: JSON.stringify(linkedinBody),
            });
            const liData = await liResp.json();
            if (!liResp.ok) throw new Error(liData.message || "LinkedIn post failed");
            publishResult = { success: true, platform_post_id: liData.id, platform: "linkedin" };
            break;
          }
          case "twitter": {
            if (!accessToken) throw new Error("X/Twitter access token not configured. Connect your account first.");
            const tweetResp = await fetch("https://api.twitter.com/2/tweets", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ text: content }),
            });
            const tweetData = await tweetResp.json();
            if (!tweetResp.ok) throw new Error(tweetData.detail || "Twitter post failed");
            publishResult = { success: true, platform_post_id: tweetData.data?.id, platform: "twitter" };
            break;
          }
          default:
            publishResult = { success: false, error: `Platform '${platform}' not yet supported for direct posting` };
        }
      } catch (err: any) {
        publishResult = { success: false, error: err.message };
      }

      // Update post status in DB
      if (post_id) {
        const adminClient = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );
        await adminClient
          .from("social_posts")
          .update({
            status: publishResult.success ? "published" : "failed",
            published_at: publishResult.success ? new Date().toISOString() : null,
            external_post_id: publishResult.platform_post_id || null,
            error_message: publishResult.error || null,
          })
          .eq("id", post_id);
      }

      return new Response(JSON.stringify(publishResult), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── List connected accounts ──
    if (action === "list_accounts") {
      const { data: accounts, error } = await supabase
        .from("social_accounts")
        .select("id, platform, account_name, connection_status, platform_account_id, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return new Response(JSON.stringify({ success: true, accounts }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Social publisher error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
