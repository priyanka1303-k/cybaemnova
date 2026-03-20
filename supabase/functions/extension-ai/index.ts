import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);

    if (claimsError || !claimsData?.user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.user.id;
    const { queryType, context } = await req.json();

    // Get user's profile for tenant check
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id, full_name")
      .eq("id", userId)
      .single();

    // Check if AI is enabled in extension
    const { data: settings } = await supabase
      .from("chrome_extension_settings")
      .select("ai_enabled")
      .eq("tenant_id", profile?.tenant_id)
      .single();

    if (settings && !settings.ai_enabled) {
      return new Response(
        JSON.stringify({ error: "AI assist is disabled for your organization" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build prompt based on query type
    let systemPrompt = `You are a B2B sales intelligence assistant for Cybaem Nova, an IT services company.
    
Cybaem Nova Services:
- IT Infrastructure Management
- Managed IT Services / AMC
- Cloud Services & DevOps
- Cybersecurity
- Website Development
- Digital Marketing
- IT Staff Augmentation

Be concise, actionable, and sales-focused. Keep responses under 150 words.`;

    let userPrompt = "";

    const companyInfo = `Company: ${context.companyName || "Unknown"}
Industry: ${context.industry || "Unknown"}
Location: ${context.location || "Unknown"}
Signals: ${context.signals?.map((s: any) => s.label).join(", ") || "None detected"}`;

    switch (queryType) {
      case "needs":
        userPrompt = `${companyInfo}

Based on this company profile, assess if they likely need IT services. Consider:
1. Their industry's typical IT needs
2. Any hiring/tech signals detected
3. Growth indicators

Provide a brief YES/NO assessment with 2-3 bullet points explaining why.`;
        break;

      case "service":
        userPrompt = `${companyInfo}

What Cybaem Nova service would best fit this company? Consider the detected signals and provide:
1. Primary recommended service
2. Secondary service to pitch
3. One-line value proposition for each`;
        break;

      case "linkedin":
        userPrompt = `${companyInfo}
Sender: ${profile?.full_name || "Sales Executive"} from Cybaem Nova

Write a short LinkedIn connection request/message (under 100 words) that:
1. References something specific about their company
2. Mentions a relevant Cybaem Nova service
3. Ends with a soft ask (no hard sell)

Make it personal and professional.`;
        break;

      case "email":
        userPrompt = `${companyInfo}
Sender: ${profile?.full_name || "Sales Executive"} from Cybaem Nova

Write a cold email (under 150 words) that:
1. Has a compelling subject line
2. Opens with a pain point or observation
3. Briefly mentions how Cybaem Nova can help
4. Ends with a clear CTA

Format: 
Subject: [subject]
[email body]`;
        break;

      default:
        userPrompt = `${companyInfo}

Provide a quick sales intelligence summary for this company.`;
    }

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-5-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 500,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "AI rate limit reached. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error("AI request failed");
    }

    const aiData = await aiResponse.json();
    const responseText = aiData.choices?.[0]?.message?.content || "Unable to generate response";

    // Log AI usage
    await supabase.from("chrome_extension_logs").insert({
      user_id: userId,
      tenant_id: profile?.tenant_id,
      action: "ai_query",
      metadata: {
        query_type: queryType,
        company_name: context.companyName,
      },
    });

    return new Response(
      JSON.stringify({ response: responseText }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Extension AI error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "AI request failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
