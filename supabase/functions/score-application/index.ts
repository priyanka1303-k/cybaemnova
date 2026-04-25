// Score an HR application using Lovable AI Gateway.
// Triggered after public submission. Public access (no JWT) — protected by RPC-style validation.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface ReqBody { application_id?: string }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { application_id }: ReqBody = await req.json();
    if (!application_id) {
      return new Response(JSON.stringify({ error: "application_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Load application + answers + role
    const { data: app, error: appErr } = await supabase
      .from("hr_applications")
      .select("id, full_name, role, role_id, ai_score")
      .eq("id", application_id)
      .single();
    if (appErr || !app) {
      return new Response(JSON.stringify({ error: "Application not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (app.ai_score !== null && app.ai_score !== undefined) {
      // already scored — idempotent
      return new Response(JSON.stringify({ ok: true, skipped: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: answers } = await supabase
      .from("hr_application_answers")
      .select("question_label, answer_text")
      .eq("application_id", application_id);

    const answersText = (answers || [])
      .filter(a => a.answer_text && a.answer_text.trim())
      .map(a => `Q: ${a.question_label}\nA: ${a.answer_text}`)
      .join("\n\n");

    if (!answersText) {
      await supabase.from("hr_applications").update({ ai_score: 0, ai_band: "Weak", ai_insights: "No answers submitted." } as any).eq("id", application_id);
      return new Response(JSON.stringify({ ok: true, score: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const systemPrompt = `You are an expert technical recruiter evaluating candidate answers for a "${app.role || "general"}" role.
Score the candidate from 0 to 100 based on:
- Depth, clarity and structure of answers
- Role-specific keyword & concept relevance
- Practical experience signals
- Communication quality
Be strict but fair. Reward concrete examples and metrics. Penalize one-word or empty answers.`;

    const userPrompt = `Candidate: ${app.full_name}\nRole: ${app.role || "Unknown"}\n\nAnswers:\n${answersText}\n\nReturn the evaluation using the score_candidate tool.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "score_candidate",
            description: "Return the candidate evaluation",
            parameters: {
              type: "object",
              properties: {
                score: { type: "number", description: "0-100" },
                band: { type: "string", enum: ["Strong", "Average", "Weak"] },
                strengths: { type: "array", items: { type: "string" } },
                weaknesses: { type: "array", items: { type: "string" } },
                summary: { type: "string", description: "2-3 sentence hiring-manager summary" },
                keywords_matched: { type: "array", items: { type: "string" } },
              },
              required: ["score", "band", "summary", "strengths", "weaknesses", "keywords_matched"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "score_candidate" } },
      }),
    });

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      console.error("AI gateway error", aiResp.status, txt);
      const msg = aiResp.status === 429 ? "Rate limit exceeded" : aiResp.status === 402 ? "Add credits in Settings → Workspace → Usage" : "AI scoring failed";
      return new Response(JSON.stringify({ error: msg }), { status: aiResp.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    const args = toolCall ? JSON.parse(toolCall.function.arguments) : null;

    if (!args) {
      console.error("No tool call in AI response", JSON.stringify(aiJson).slice(0, 500));
      return new Response(JSON.stringify({ error: "AI returned no structured score" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const score = Math.max(0, Math.min(100, Number(args.score) || 0));
    const band = score >= 80 ? "Strong" : score >= 50 ? "Average" : "Weak";

    const insights = [
      `Summary: ${args.summary}`,
      args.strengths?.length ? `Strengths:\n• ${args.strengths.join("\n• ")}` : "",
      args.weaknesses?.length ? `Watch-outs:\n• ${args.weaknesses.join("\n• ")}` : "",
    ].filter(Boolean).join("\n\n");

    await supabase.from("hr_applications").update({
      ai_score: score,
      ai_band: band,
      ai_insights: insights,
      ai_keywords_matched: args.keywords_matched || [],
    } as any).eq("id", application_id);

    return new Response(JSON.stringify({ ok: true, score, band }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("score-application error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
