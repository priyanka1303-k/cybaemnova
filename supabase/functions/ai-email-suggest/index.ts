import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { lastEmail, leadDetails, conversationHistory, tone } = await req.json();

    if (!lastEmail) {
      return new Response(
        JSON.stringify({ error: "lastEmail is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const toneInstruction = tone === "friendly"
      ? "Use a warm, friendly, conversational tone."
      : tone === "sales"
      ? "Use a persuasive, sales-focused tone highlighting value propositions."
      : "Use a professional, business-appropriate tone.";

    const systemPrompt = `You are a CRM email assistant for a B2B IT services company (Cybaem Technologies). 
Generate exactly 3 email reply suggestions based on the context provided.
${toneInstruction}

Return a JSON object with this structure:
{
  "suggestions": [
    {"type": "short", "subject": "Re: ...", "body": "..."},
    {"type": "detailed", "subject": "Re: ...", "body": "..."},
    {"type": "followup", "subject": "Re: ...", "body": "..."}
  ]
}

Rules:
- "short": Brief 2-3 sentence reply acknowledging and moving forward
- "detailed": Comprehensive reply addressing all points with next steps
- "followup": Gentle follow-up if no response, suggesting a call or meeting
- Use proper email formatting with greeting and sign-off
- Reference specific details from the conversation
- Never use placeholder text like [Name] - use actual names from context
- Keep replies concise and actionable`;

    const userPrompt = `Last Email Received:
Subject: ${lastEmail.subject || "No subject"}
From: ${lastEmail.from || "Unknown"}
Body: ${lastEmail.body || "No content"}

Lead/Prospect Details:
${leadDetails ? JSON.stringify(leadDetails, null, 2) : "Not available"}

Previous Conversation:
${conversationHistory || "No previous conversation"}

Generate 3 reply suggestions.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_replies",
              description: "Return 3 email reply suggestions",
              parameters: {
                type: "object",
                properties: {
                  suggestions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: { type: "string", enum: ["short", "detailed", "followup"] },
                        subject: { type: "string" },
                        body: { type: "string" },
                      },
                      required: ["type", "subject", "body"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["suggestions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_replies" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      throw new Error("AI service unavailable");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    
    let suggestions = [];
    if (toolCall?.function?.arguments) {
      try {
        const parsed = JSON.parse(toolCall.function.arguments);
        suggestions = parsed.suggestions || [];
      } catch {
        console.error("Failed to parse AI response");
      }
    }

    return new Response(
      JSON.stringify({ success: true, suggestions }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("ai-email-suggest error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
