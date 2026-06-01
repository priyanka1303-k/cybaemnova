import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData.user;
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: profile } = await admin.from("profiles").select("tenant_id").eq("id", user.id).maybeSingle();
    const tenantId = profile?.tenant_id;
    if (!tenantId) return new Response(JSON.stringify({ error: "No tenant" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: userRoles } = await admin.from("user_roles").select("role").eq("user_id", user.id);
    const isAdmin = (userRoles ?? []).some((r: any) => ["admin", "tenant_admin", "founder", "super_admin"].includes(r.role));

    const body = await req.json();
    const {
      prompt,
      enrichedPrompt,
      assetType = "social_post",
      platform,
      width = 1024,
      height = 1024,
      brandKitId,
      businessType,
      industry,
      targetAudience,
      style,
      language = "en",
      variants = 1,
      model = "google/gemini-3.1-flash-image-preview",
      title,
    } = body ?? {};

    if (!prompt || typeof prompt !== "string") {
      return new Response(JSON.stringify({ error: "prompt is required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Brand kit enrichment
    let brandLine = "";
    if (brandKitId) {
      const { data: kit } = await admin.from("marketing_brand_kits").select("*").eq("id", brandKitId).maybeSingle();
      if (kit) {
        const colors = [kit.primary_color, kit.secondary_color, kit.accent_color].filter(Boolean).join(", ");
        brandLine = `\nBrand: ${kit.name}. Brand colors: ${colors}. ${kit.guidelines ?? ""}`;
      }
    }

    const finalPrompt = `${enrichedPrompt || prompt}
Asset type: ${assetType}. Platform: ${platform ?? "general"}. Dimensions: ${width}x${height}.
${businessType ? `Business type: ${businessType}.` : ""}
${industry ? `Industry: ${industry}.` : ""}
${targetAudience ? `Target audience: ${targetAudience}.` : ""}
${style ? `Style: ${style}.` : ""}
Language: ${language}. Make it professional, on-brand, high-resolution, marketing-ready.${brandLine}`;

    const n = Math.min(Math.max(1, Number(variants) || 1), 4);
    const calls = Array.from({ length: n }).map(async () => {
      const isGemini = model.startsWith("google/");
      const reqBody = isGemini
        ? {
            model,
            messages: [{ role: "user", content: finalPrompt }],
            modalities: ["image", "text"],
          }
        : {
            model,
            prompt: finalPrompt,
            size: `${width}x${height}`,
            quality: "low",
            n: 1,
          };
      const r = await fetch("https://ai.gateway.lovable.dev/v1/images/generations", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(reqBody),
      });
      if (!r.ok) {
        const txt = await r.text();
        return { error: `Gateway ${r.status}: ${txt.slice(0, 300)}` };
      }
      const json = await r.json();
      const b64 = json?.data?.[0]?.b64_json;
      if (!b64) return { error: "No image returned" };
      return { b64 };
    });

    const results = await Promise.all(calls);
    const errors = results.filter((r: any) => r.error).map((r: any) => r.error);
    const images = results.filter((r: any) => r.b64);

    if (images.length === 0) {
      return new Response(JSON.stringify({ error: errors[0] || "Generation failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Upload images to storage
    const uploaded: string[] = [];
    for (let i = 0; i < images.length; i++) {
      const b64 = (images[i] as any).b64 as string;
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const path = `${tenantId}/${Date.now()}-${i}-${crypto.randomUUID().slice(0, 8)}.png`;
      const { error: upErr } = await admin.storage
        .from("marketing-studio-assets")
        .upload(path, bytes, { contentType: "image/png", upsert: false });
      if (upErr) {
        console.error("upload failed", upErr);
        continue;
      }
      const { data: pub } = admin.storage.from("marketing-studio-assets").getPublicUrl(path);
      uploaded.push(pub.publicUrl);
    }

    if (uploaded.length === 0) {
      return new Response(JSON.stringify({ error: "Upload failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Persist asset row
    const { data: asset, error: insErr } = await admin
      .from("marketing_assets")
      .insert({
        tenant_id: tenantId,
        title: title || (prompt.slice(0, 80)),
        prompt,
        enriched_prompt: enrichedPrompt ?? null,
        asset_type: assetType,
        platform,
        width,
        height,
        image_url: uploaded[0],
        thumbnail_url: uploaded[0],
        variants: uploaded.map((u) => ({ url: u })),
        brand_kit_id: brandKitId ?? null,
        business_type: businessType ?? null,
        industry: industry ?? null,
        target_audience: targetAudience ?? null,
        style: style ?? null,
        language,
        model,
        status: isAdmin ? "approved" : "pending_approval",
        approved_by: isAdmin ? user.id : null,
        approved_at: isAdmin ? new Date().toISOString() : null,
        created_by: user.id,
      })
      .select()
      .single();

    if (insErr) {
      console.error("insert failed", insErr);
      return new Response(JSON.stringify({ error: insErr.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ success: true, asset, urls: uploaded, errors }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-image error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
