// Edge function: visit-mom-ai
// Summarizes meeting notes & extracts action items using Lovable AI Gateway.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface Body {
  agenda?: string;
  discussion?: string;
  decisions?: string;
  next_steps?: string;
  visit_title?: string;
  client?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body: Body = await req.json().catch(() => ({}));
    const text = [
      body.visit_title && `Visit: ${body.visit_title}`,
      body.client && `Client: ${body.client}`,
      body.agenda && `Agenda:\n${body.agenda}`,
      body.discussion && `Discussion:\n${body.discussion}`,
      body.decisions && `Decisions:\n${body.decisions}`,
      body.next_steps && `Next Steps:\n${body.next_steps}`,
    ].filter(Boolean).join('\n\n');

    if (!text.trim()) {
      return new Response(JSON.stringify({ error: 'No content provided' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'AI gateway not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const resp = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You are an enterprise meeting-minutes assistant. Produce a JSON object with keys: summary (2-3 crisp sentences), action_items (array of { title, owner_hint, due_hint, priority: low|medium|high|urgent }), keywords (array of 4-8 short strings), sentiment (positive|neutral|negative|mixed), outcome (successful|inconclusive|follow_up_required|lost). Reply ONLY with valid minified JSON.',
          },
          { role: 'user', content: text },
        ],
        temperature: 0.3,
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      return new Response(JSON.stringify({ error: 'AI gateway error', detail: err.slice(0, 500) }), {
        status: resp.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const json = await resp.json();
    const raw: string = json?.choices?.[0]?.message?.content || '{}';
    // strip code fences if present
    const cleaned = raw.replace(/```json|```/g, '').trim();
    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { summary: cleaned, action_items: [], keywords: [], sentiment: 'neutral', outcome: 'inconclusive' };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
