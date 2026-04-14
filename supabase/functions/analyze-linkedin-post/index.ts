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

    const userId = userData.user.id;
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .single();

    if (!profile?.tenant_id) {
      return new Response(JSON.stringify({ error: "Tenant not found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: analyze a single LinkedIn post
    if (action === "analyze") {
      const { post_content, author_name, author_headline, post_timestamp, post_url } = body;

      if (!post_content) {
        return new Response(JSON.stringify({ error: "post_content is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const systemPrompt = `You are an AI assistant integrated into a CRM system. Analyze LinkedIn post data and identify business requirements (leads).

INSTRUCTIONS:
1. Determine if the post is a "lead intent post" (user looking for services, recommendations, or solutions).
2. Identify requirement type: Digital Marketing, Software Development (CRM/ERP/App), IT Support / Managed IT Services, Cloud Services, Cybersecurity, or Other.
3. Extract intent signals like "looking for", "need help with", "recommend someone", "any agency for", "require".
4. Assign a Lead Score (1-10): 8-10=Strong buying intent, 5-7=Moderate interest, 1-4=Low intent.
5. Extract structured data including urgency and suggested action.
6. Generate a professional, non-salesy LinkedIn comment (2-3 lines, consultant tone, helpful not pushy).
7. Generate a professional DM message (3-5 lines, consultant tone, offering value without hard sell).

Return ONLY valid JSON with this exact structure:
{
  "is_lead": true/false,
  "lead_score": number,
  "requirement_type": "string",
  "intent_summary": "1-2 line summary",
  "urgency": "High/Medium/Low",
  "suggested_action": "Comment/DM/Ignore",
  "prospect_name": "author name",
  "post_url": "url",
  "ai_comment": "Professional LinkedIn comment to post",
  "ai_dm_message": "Professional DM message to send"
}`;

      const userPrompt = `Analyze this LinkedIn post for lead intent:

Author: ${author_name || "Unknown"}
Headline: ${author_headline || "Unknown"}
Post Date: ${post_timestamp || "Unknown"}
Post URL: ${post_url || "N/A"}

Post Content:
${post_content}`;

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
        return new Response(JSON.stringify({ error: "AI analysis failed" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "{}";
      let analysis;
      try {
        analysis = JSON.parse(content);
      } catch {
        analysis = { is_lead: false, lead_score: 0, requirement_type: "Unknown", intent_summary: "Could not analyze", urgency: "Low", suggested_action: "Ignore" };
      }

      // Save to database
      const { data: saved, error: saveError } = await supabase
        .from("linkedin_post_analyses")
        .insert({
          tenant_id: profile.tenant_id,
          post_url: post_url || analysis.post_url,
          post_content,
          author_name: author_name || analysis.prospect_name,
          author_headline,
          post_timestamp: post_timestamp || null,
          is_lead: analysis.is_lead || false,
          lead_score: analysis.lead_score || 0,
          requirement_type: analysis.requirement_type,
          intent_summary: analysis.intent_summary,
          urgency: analysis.urgency || "Low",
          suggested_action: analysis.suggested_action || "Ignore",
          ai_comment: analysis.ai_comment,
          ai_dm_message: analysis.ai_dm_message,
          prospect_name: author_name || analysis.prospect_name,
          analyzed_by: userId,
          status: "new",
        })
        .select()
        .single();

      if (saveError) {
        console.error("Save error:", saveError);
      }

      return new Response(JSON.stringify({ success: true, analysis, saved_id: saved?.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: generate search queries
    if (action === "generate_queries") {
      const queryPrompt = `Generate 20 high-intent LinkedIn search queries to find posts where users are actively looking for IT/tech services.

Focus areas:
- Digital Marketing (SEO, PPC, social media marketing)
- IT Support / Managed IT Services
- CRM / ERP / Software Development
- Cloud Services / Migration
- Cybersecurity
- Website Development

Include variations with these intent signals:
- "looking for"
- "need help"
- "recommend"
- "any agency"
- "require"
- "searching for"
- "can anyone suggest"

Return ONLY valid JSON:
{
  "queries": [
    { "query": "search string", "category": "Digital Marketing|IT Support|Software Dev|Cloud|Cybersecurity|Web Dev", "intent_strength": "high|medium" }
  ]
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
            { role: "system", content: "You generate LinkedIn search queries for B2B lead discovery. Return only valid JSON." },
            { role: "user", content: queryPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) {
          return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        if (status === 402) {
          return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        return new Response(JSON.stringify({ error: "Failed to generate queries" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "{}";
      let result;
      try { result = JSON.parse(content); } catch { result = { queries: [] }; }

      return new Response(JSON.stringify({ success: true, ...result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action. Use 'analyze' or 'generate_queries'." }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("LinkedIn analysis error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
