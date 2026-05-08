// Phase 3: Deep AI analysis on a transcribed recording.
// Produces quality score, agent score, CSAT estimate, action items,
// follow-up draft, and (optionally) auto-creates a follow-up task.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ANALYSIS_TOOL = {
  type: "function",
  function: {
    name: "analyze_call",
    description: "Return enterprise call quality analytics.",
    parameters: {
      type: "object",
      properties: {
        summary: { type: "string" },
        sentiment: { type: "string", enum: ["positive", "neutral", "negative"] },
        keywords: { type: "array", items: { type: "string" } },
        action_items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              owner: { type: "string", enum: ["agent", "customer"] },
              due_in_days: { type: "integer" },
            },
            required: ["title", "owner"],
          },
        },
        follow_up_text: { type: "string", description: "Draft email/WhatsApp follow-up to send to the customer." },
        quality_score: { type: "integer", description: "Overall call quality 0-100." },
        agent_score: { type: "integer", description: "Agent professionalism 0-100." },
        csat_score: { type: "integer", description: "Estimated customer satisfaction 0-100." },
        coaching_tips: { type: "array", items: { type: "string" } },
        escalate: { type: "boolean", description: "True if this call needs management escalation." },
      },
      required: ["summary", "sentiment", "quality_score", "agent_score", "csat_score"],
      additionalProperties: false,
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { recording_id, auto_create_task = true } = await req.json();
    if (!recording_id) {
      return new Response(JSON.stringify({ error: "recording_id required" }), { status: 400, headers: corsHeaders });
    }

    const { data: rec, error: recErr } = await supabase
      .from("call_recordings")
      .select("id, tenant_id, call_id, transcription, summary")
      .eq("id", recording_id)
      .maybeSingle();
    if (recErr || !rec) {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: corsHeaders });
    }
    if (!rec.transcription) {
      return new Response(JSON.stringify({ error: "Recording has no transcription yet" }), { status: 400, headers: corsHeaders });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: call } = await admin
      .from("calls")
      .select("id, tenant_id, agent_user_id, lead_id, deal_id, ticket_id, client_id, contact_number, direction")
      .eq("id", rec.call_id)
      .maybeSingle();

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not configured");

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an enterprise contact-center quality analyst. Score strictly. Return only via the analyze_call tool." },
          { role: "user", content: `Analyze this customer call transcript:\n\n${rec.transcription.slice(0, 16000)}` },
        ],
        tools: [ANALYSIS_TOOL],
        tool_choice: { type: "function", function: { name: "analyze_call" } },
      }),
    });

    if (!aiRes.ok) {
      const t = await aiRes.text();
      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, try again shortly." }), { status: 429, headers: corsHeaders });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add credits in Workspace > Usage." }), { status: 402, headers: corsHeaders });
      }
      return new Response(JSON.stringify({ error: t }), { status: aiRes.status, headers: corsHeaders });
    }

    const aiJson = await aiRes.json();
    const args = aiJson.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    const parsed = args ? JSON.parse(args) : {};

    await admin.from("call_recordings").update({
      summary: parsed.summary ?? rec.summary,
      sentiment: parsed.sentiment ?? null,
      keywords: parsed.keywords ?? null,
      action_items: parsed.action_items ?? null,
      follow_up_text: parsed.follow_up_text ?? null,
      quality_score: parsed.quality_score ?? null,
      agent_score: parsed.agent_score ?? null,
      csat_score: parsed.csat_score ?? null,
      analyzed_at: new Date().toISOString(),
    }).eq("id", rec.id);

    // CRM automation: create a follow-up task if requested and we have an owner
    const automations: any[] = [];
    if (auto_create_task && call?.agent_user_id && parsed.action_items?.length) {
      const first = parsed.action_items[0];
      const due = new Date(Date.now() + ((first.due_in_days ?? 1) * 24 * 60 * 60 * 1000)).toISOString();
      try {
        const { data: task, error: taskErr } = await admin.from("tasks").insert({
          tenant_id: rec.tenant_id,
          title: `Call follow-up: ${first.title}`.slice(0, 255),
          description: parsed.follow_up_text ?? parsed.summary,
          assigned_to: call.agent_user_id,
          created_by: call.agent_user_id,
          due_date: due,
          priority: parsed.escalate ? "high" : "medium",
          status: "pending",
          related_lead_id: call.lead_id,
          related_deal_id: call.deal_id,
        }).select("id").maybeSingle();
        if (!taskErr && task) {
          automations.push({ automation_type: "follow_up_task", target_table: "tasks", target_id: task.id });
        }
      } catch (_) { /* tasks table optional */ }
    }

    if (parsed.escalate && call?.ticket_id) {
      automations.push({ automation_type: "escalation_flag", target_table: "tickets", target_id: call.ticket_id, payload: { reason: parsed.summary } });
    }

    if (automations.length) {
      await admin.from("call_ai_automations").insert(automations.map(a => ({
        ...a,
        tenant_id: rec.tenant_id,
        call_id: rec.call_id,
        recording_id: rec.id,
      })));
    }

    return new Response(JSON.stringify({ ok: true, analysis: parsed, automations }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze error", e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders });
  }
});
