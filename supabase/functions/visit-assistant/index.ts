import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface VisitContext {
  total: number;
  today: number;
  pending_approvals: number;
  overdue: number;
  completed_30d: number;
  cancelled_30d: number;
  missing_mom: number;
  top_engineers: { name: string; visits: number; completed: number }[];
  by_module: Record<string, number>;
  recent: { title: string; status: string; date: string; module: string }[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { messages, context } = (await req.json()) as {
      messages: { role: 'user' | 'assistant'; content: string }[];
      context: VisitContext;
    };

    if (!messages?.length) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'AI gateway not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemPrompt = `You are an expert Field Operations Copilot inside an enterprise CRM/ITSM platform.
You analyze visit management data and give concise, actionable, business-friendly answers.

Live context snapshot for this tenant:
- Total visits: ${context.total}
- Today's visits: ${context.today}
- Pending approvals: ${context.pending_approvals}
- Overdue: ${context.overdue}
- Completed (30d): ${context.completed_30d}
- Cancelled (30d): ${context.cancelled_30d}
- Completed visits missing MOM: ${context.missing_mom}
- Module distribution: ${JSON.stringify(context.by_module)}
- Top engineers: ${JSON.stringify(context.top_engineers)}
- Recent visits: ${JSON.stringify(context.recent.slice(0, 10))}

Rules:
- Be direct. Use short paragraphs and bullet points.
- Cite specific numbers from the context when relevant.
- Suggest workflows, follow-ups, or escalations only when supported by the data.
- If the user asks something outside visit management, gently redirect.
- Never invent visits, engineers, or modules that aren't in context.`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Lovable-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        stream: false,
      }),
    });

    if (!aiResponse.ok) {
      const txt = await aiResponse.text();
      return new Response(JSON.stringify({ error: txt }), {
        status: aiResponse.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await aiResponse.json();
    const reply = data?.choices?.[0]?.message?.content || 'No response';

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
