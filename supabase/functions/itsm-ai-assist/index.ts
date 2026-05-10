// ITSM AI Assist - categorize tickets, suggest resolutions, draft RCA
// Uses Lovable AI Gateway with Gemini 3 Flash
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPTS: Record<string, string> = {
  categorize:
    "You are an ITSM triage assistant. Given a ticket subject and description, return a JSON object with: category (one of: hardware, software, network, access, security, email, cloud, database, other), priority (low|medium|high|critical), suggested_team (text), and reasoning (one short sentence). Output ONLY valid JSON, no markdown.",
  resolve:
    "You are a senior IT support engineer. Given a ticket, propose 3 concise resolution steps (numbered) and one likely root cause. Format as plain text suitable for an internal note.",
  rca:
    "You are an ITSM problem manager. Given an incident summary, draft a Root Cause Analysis with these sections: 1) Summary, 2) Impact, 3) Probable Root Cause, 4) Contributing Factors, 5) Permanent Fix Recommendation, 6) Prevention. Use concise enterprise language.",
  kb_suggest:
    "You are a knowledge base assistant. Given a ticket, suggest a KB article title and a 4-step troubleshooting outline. Return as plain text.",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { mode, subject, description, context } = await req.json();
    const system = SYSTEM_PROMPTS[mode];
    if (!system) {
      return new Response(JSON.stringify({ error: "Invalid mode" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "AI gateway not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userText = [
      subject ? `Subject: ${subject}` : "",
      description ? `Description: ${description}` : "",
      context ? `Context: ${context}` : "",
    ].filter(Boolean).join("\n\n");

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: system },
          { role: "user", content: userText },
        ],
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      if (resp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (resp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add credits in workspace settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: `AI request failed: ${errBody}` }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const json = await resp.json();
    const text = json?.choices?.[0]?.message?.content ?? "";

    let parsed: unknown = null;
    if (mode === "categorize") {
      try {
        const match = text.match(/\{[\s\S]*\}/);
        parsed = match ? JSON.parse(match[0]) : null;
      } catch (_) { parsed = null; }
    }

    return new Response(JSON.stringify({ text, parsed }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
