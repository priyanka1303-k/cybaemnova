import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";

    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: u } = await userClient.auth.getUser();
    const user = u.user;
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: profile } = await admin.from("profiles").select("tenant_id").eq("id", user.id).maybeSingle();
    const tenantId = profile?.tenant_id;

    const { copyType = "caption", prompt, language = "en", platform, brand, assetId } = await req.json();
    if (!prompt) {
      return new Response(JSON.stringify({ error: "prompt is required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const typeInstructions: Record<string, string> = {
      caption: "Write a punchy social caption (max 220 chars).",
      hashtags: "Return 12-18 high-quality hashtags as a single space-separated string.",
      ad_copy: "Write a compelling ad copy: headline (max 40 chars), primary text (max 125 chars), description (max 30 chars).",
      headline: "Write 5 conversion-focused headline variants.",
      slogan: "Write 5 short brand slogans.",
      cta: "Write 6 short call-to-action button labels (max 4 words each).",
      subject_line: "Write 5 high-open-rate email subject lines.",
      short_description: "Write a 1-2 sentence product/service description.",
      long_description: "Write a 4-6 sentence detailed description.",
      email_body: "Write a complete marketing email body with greeting, hook, value, CTA, sign-off.",
      landing_page: "Write landing page hero copy: headline, sub-headline, 3 benefit bullets, CTA.",
    };

    const sys = `You are a senior marketing copywriter. Respond in ${language}. ${typeInstructions[copyType] || typeInstructions.caption}
Return JSON: { "result": "...", "alternatives": ["...","..."] }. Be concrete, specific, never generic.`;
    const userMsg = `Brief: ${prompt}
Platform: ${platform ?? "—"}
Brand: ${brand ?? "—"}`;

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: sys }, { role: "user", content: userMsg }],
        response_format: { type: "json_object" },
      }),
    });
    if (!r.ok) {
      if (r.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (r.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI ${r.status}`);
    }
    const data = await r.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch { parsed = { result: raw }; }

    if (tenantId) {
      await admin.from("marketing_copy_generations").insert({
        tenant_id: tenantId,
        copy_type: copyType,
        prompt,
        output: parsed,
        language,
        platform,
        asset_id: assetId ?? null,
        created_by: user.id,
      });
    }

    return new Response(JSON.stringify({ success: true, ...parsed }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
