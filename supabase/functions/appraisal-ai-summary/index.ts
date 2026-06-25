import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { appraisalId } = await req.json();
    if (!appraisalId) throw new Error("appraisalId required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: userRes } = await supabase.auth.getUser(token);
    const userId = userRes?.user?.id ?? null;

    const { data: appraisal, error: aErr } = await supabase
      .from("appraisals").select("*").eq("id", appraisalId).maybeSingle();
    if (aErr || !appraisal) throw new Error("Appraisal not found");

    const { data: responses } = await supabase
      .from("appraisal_responses").select("*").eq("appraisal_id", appraisalId);
    const { data: goals } = await supabase
      .from("appraisal_goals").select("*").eq("appraisal_id", appraisalId);
    const { data: feedback } = await supabase
      .from("appraisal_360_feedback").select("*")
      .eq("appraisal_id", appraisalId).eq("status", "submitted");

    const prompt = `You are an HR performance analyst. Analyze this appraisal and produce a strict JSON object with keys: summary (string, 4-6 sentences), strengths (string[]), improvement_areas (string[]), training_recommendations (string[]), promotion_readiness (one of: ready_now, ready_6_12_months, develop, not_ready), risk_flags (string[]).

Appraisal scores: self=${appraisal.self_score} manager=${appraisal.manager_score} dept_head=${appraisal.dept_head_score} hr=${appraisal.hr_score} attendance=${appraisal.attendance_score} learning=${appraisal.learning_score} final=${appraisal.final_score}
Manager strengths: ${appraisal.manager_strengths || "—"}
Manager improvements: ${appraisal.manager_improvements || "—"}
Manager comments: ${appraisal.manager_comments || "—"}
HR comments: ${appraisal.hr_comments || "—"}

Competency ratings (${(responses || []).length} items): ${JSON.stringify((responses || []).slice(0, 40).map((r: any) => ({ k: r.item_key, self: r.self_rating, mgr: r.manager_rating })))}

Goals (${(goals || []).length}): ${JSON.stringify((goals || []).map((g: any) => ({ goal: g.goal_title, ach: g.achievement, pct: g.completion_pct })))}

360 feedback (${(feedback || []).length} reviewers): ${JSON.stringify((feedback || []).map((f: any) => ({ rel: f.reviewer_relationship, score: f.overall_score, str: f.strengths, imp: f.improvements })))}

Return ONLY valid JSON, no markdown fences.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an HR performance analyst. Return strict JSON only." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (aiResp.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (aiResp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (!aiResp.ok) throw new Error(`AI gateway error ${aiResp.status}`);

    const data = await aiResp.json();
    const content = data?.choices?.[0]?.message?.content || "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(content); } catch { parsed = { summary: content }; }

    const row = {
      tenant_id: appraisal.tenant_id,
      appraisal_id: appraisalId,
      summary: parsed.summary || null,
      strengths: parsed.strengths || [],
      improvement_areas: parsed.improvement_areas || [],
      training_recommendations: parsed.training_recommendations || [],
      promotion_readiness: parsed.promotion_readiness || null,
      risk_flags: parsed.risk_flags || [],
      model: "google/gemini-2.5-flash",
      generated_by: userId,
    };

    const { data: existing } = await supabase.from("appraisal_ai_summaries").select("id").eq("appraisal_id", appraisalId).maybeSingle();
    if (existing?.id) {
      await supabase.from("appraisal_ai_summaries").update(row).eq("id", existing.id);
    } else {
      await supabase.from("appraisal_ai_summaries").insert(row);
    }

    return new Response(JSON.stringify({ ok: true, summary: row }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("appraisal-ai-summary error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
