// Technician AI assist: categorize tickets, suggest resolutions, summarize timelines
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'AI gateway not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { mode, subject, description, timeline } = await req.json();

    let system = 'You are an expert IT service desk technician assistant. Be concise and actionable.';
    let user = '';
    if (mode === 'categorize') {
      system += ' Output STRICT JSON only with shape {"priority":"low|medium|high|critical","category":"string","reason":"string"}.';
      user = `Subject: ${subject || ''}\nDescription: ${description || ''}\nClassify the priority and a likely category.`;
    } else if (mode === 'suggest_resolution') {
      user = `Ticket subject: ${subject || ''}\nDescription: ${description || ''}\n\nProvide a numbered, step-by-step troubleshooting plan (max 6 steps), ending with verification steps.`;
    } else if (mode === 'summarize') {
      user = `Summarize this ticket timeline in 3 bullet points focused on what was done and what's pending:\n\n${timeline || ''}`;
    } else if (mode === 'voice_to_ticket') {
      system += ' Output STRICT JSON: {"subject":"string","description":"string","priority":"low|medium|high|critical"}.';
      user = `Convert this technician voice transcript into a ticket draft:\n\n${description || ''}`;
    } else {
      return new Response(JSON.stringify({ error: 'Invalid mode' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${LOVABLE_API_KEY}` },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [ { role: 'system', content: system }, { role: 'user', content: user } ],
      }),
    });

    if (res.status === 429) {
      return new Response(JSON.stringify({ error: 'Rate limit, try again shortly' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (res.status === 402) {
      return new Response(JSON.stringify({ error: 'AI credits exhausted' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (!res.ok) {
      const txt = await res.text();
      return new Response(JSON.stringify({ error: `AI error: ${txt}` }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const json = await res.json();
    const text: string = json?.choices?.[0]?.message?.content || '';

    if (mode === 'categorize' || mode === 'voice_to_ticket') {
      try {
        const cleaned = text.replace(/```json\n?|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return new Response(JSON.stringify({ ...parsed, raw: text }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } catch {
        return new Response(JSON.stringify({ text }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    return new Response(JSON.stringify({ text }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || String(e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
