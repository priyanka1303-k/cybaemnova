import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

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
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ── Action: generate_content ──────────────────────────────────────
    if (action === "generate_content") {
      const { industry, goal, target_audience, platform, topic, tone, content_type } = body;

      const systemPrompt = `You are an expert digital marketing content creator. Generate high-performing social media content.

IMPORTANT RULES:
- Tailor content to the specific platform's best practices
- Use engaging, professional language appropriate to the tone specified
- Include relevant hashtags (5-10 for Instagram/LinkedIn, 2-3 for Twitter/Facebook)
- Create compelling CTAs that drive action
- Keep platform character limits in mind (Twitter: 280 chars, LinkedIn: 3000, etc.)
- Make content authentic and value-driven, not salesy

Return ONLY valid JSON with this structure:
{
  "caption": "Main post caption/text",
  "hashtags": ["hashtag1", "hashtag2"],
  "cta_text": "Call to action text",
  "cta_url_suggestion": "Suggested CTA link path",
  "seo_keywords": ["keyword1", "keyword2"],
  "post_variations": [
    {"platform": "platform_name", "text": "Platform-optimized version"}
  ],
  "engagement_tips": ["tip1", "tip2"],
  "best_posting_time": "Suggested time to post",
  "reach_score": 1-10,
  "content_type_suggestion": "image/video/carousel/text"
}`;

      const userPrompt = `Create social media content with these parameters:
Industry: ${industry || "Technology/IT Services"}
Goal: ${goal || "Lead Generation"}
Target Audience: ${target_audience || "Business owners and decision makers"}
Platform: ${platform || "linkedin"}
Topic: ${topic || "General industry insight"}
Tone: ${tone || "Professional and helpful"}
Content Type: ${content_type || "text post"}

Generate compelling, high-engagement content optimized for the specified platform.`;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!aiResponse.ok) {
        if (aiResponse.status === 429) {
          return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (aiResponse.status === 402) {
          return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errText = await aiResponse.text();
        console.error("AI error:", errText);
        return new Response(JSON.stringify({ error: "AI content generation failed" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "{}";
      let result;
      try { result = JSON.parse(content); } catch { result = { caption: content, hashtags: [], cta_text: "" }; }

      return new Response(JSON.stringify({ success: true, content: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Action: analyze_trends ────────────────────────────────────────
    if (action === "analyze_trends") {
      const { industry, platforms } = body;

      const trendPrompt = `Analyze current digital marketing trends for the ${industry || "IT/Technology"} industry.

Return ONLY valid JSON:
{
  "trending_topics": [
    {"topic": "topic name", "relevance_score": 1-10, "platforms": ["linkedin", "twitter"], "description": "Why it's trending"}
  ],
  "recommended_hashtags": {
    "linkedin": ["hashtag1", "hashtag2"],
    "twitter": ["hashtag1", "hashtag2"],
    "instagram": ["hashtag1", "hashtag2"],
    "facebook": ["hashtag1", "hashtag2"]
  },
  "seo_keywords": [
    {"keyword": "keyword", "search_volume": "high/medium/low", "competition": "high/medium/low", "recommendation": "Why use this"}
  ],
  "content_ideas": [
    {"title": "Post idea title", "description": "Brief description", "platform": "best platform", "content_type": "image/video/text/carousel"}
  ],
  "competitor_insights": "Brief analysis of industry content trends"
}`;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "You are a digital marketing trend analyst. Provide actionable insights. Return only valid JSON." },
            { role: "user", content: trendPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        return new Response(JSON.stringify({ error: "Trend analysis failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "{}";
      let result;
      try { result = JSON.parse(content); } catch { result = { trending_topics: [], recommended_hashtags: {}, seo_keywords: [], content_ideas: [] }; }

      return new Response(JSON.stringify({ success: true, trends: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Action: optimize_seo ──────────────────────────────────────────
    if (action === "optimize_seo") {
      const { content: postContent, platform } = body;

      const seoPrompt = `Analyze and optimize this social media post for SEO and engagement:

Platform: ${platform || "linkedin"}
Content: ${postContent}

Return ONLY valid JSON:
{
  "optimized_content": "SEO-optimized version of the content",
  "seo_score": 1-10,
  "improvements": ["improvement1", "improvement2"],
  "suggested_hashtags": ["hashtag1", "hashtag2"],
  "suggested_keywords": ["keyword1", "keyword2"],
  "readability_score": 1-10,
  "engagement_prediction": "high/medium/low",
  "character_count": number,
  "platform_compliance": true/false,
  "tips": ["actionable tip 1", "actionable tip 2"]
}`;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "You are an SEO and social media optimization expert. Return only valid JSON." },
            { role: "user", content: seoPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        return new Response(JSON.stringify({ error: "SEO optimization failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "{}";
      let result;
      try { result = JSON.parse(content); } catch { result = { seo_score: 0, improvements: [] }; }

      return new Response(JSON.stringify({ success: true, optimization: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action. Use 'generate_content', 'analyze_trends', or 'optimize_seo'." }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Marketing content error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
