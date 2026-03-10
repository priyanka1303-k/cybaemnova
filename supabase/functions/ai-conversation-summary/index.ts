import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { entityType, entityId, entityName, comments, notes, status } = await req.json();

    // Build context for AI
    const conversationContext = comments?.length
      ? comments.map((c: any) => `[${c.date}] ${c.author}: ${c.content}`).join('\n')
      : 'No comments recorded.';

    const systemPrompt = `You are a CRM AI assistant that analyzes sales conversations and interactions. 
Given the conversation history, notes, and status of a ${entityType}, provide:
1. A concise summary (2-3 sentences) of the overall conversation and relationship status
2. 3-5 suggested next actions based on the current stage
3. Overall sentiment (positive, neutral, or negative)
4. Key topics discussed (2-4 keywords)

Respond ONLY using the tool provided.`;

    const userPrompt = `Analyze this ${entityType} record:
Name: ${entityName}
Current Status: ${status || 'Unknown'}
Notes: ${notes || 'None'}

Conversation History:
${conversationContext}`;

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
              name: "provide_summary",
              description: "Provide the conversation summary and analysis",
              parameters: {
                type: "object",
                properties: {
                  summary: { type: "string", description: "2-3 sentence summary" },
                  nextActions: {
                    type: "array",
                    items: { type: "string" },
                    description: "3-5 suggested next actions",
                  },
                  sentiment: {
                    type: "string",
                    enum: ["positive", "neutral", "negative"],
                  },
                  keyTopics: {
                    type: "array",
                    items: { type: "string" },
                    description: "2-4 key topics",
                  },
                },
                required: ["summary", "nextActions", "sentiment", "keyTopics"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "provide_summary" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      const text = await response.text();
      console.error("AI gateway error:", status, text);

      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add AI credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ error: "AI service unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    
    // Extract tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback: try to parse from content
    return new Response(JSON.stringify({
      summary: data.choices?.[0]?.message?.content || "Unable to generate summary.",
      nextActions: ["Follow up with the client", "Review conversation history"],
      sentiment: "neutral",
      keyTopics: ["follow-up"],
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("AI summary error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
