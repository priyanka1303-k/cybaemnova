// Proposal AI Generate — generates section content for Proposal Builder 2.0
// using Lovable AI Gateway. Pulls context from a Lead / Deal / Prospect / Client
// or manual brief, returns structured proposal sections.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ReqBody {
  section_key: string; // 'exec_summary' | 'project_overview' | 'features' | 'scope' | 'benefits' | 'implementation_plan' | 'commercial_notes'
  source_type?: 'lead' | 'deal' | 'prospect' | 'client' | 'manual';
  source_id?: string;
  brief?: string;
  template?: string;
  client_name?: string;
  industry?: string;
  currency?: string;
}

const SYS_PROMPTS: Record<string, string> = {
  exec_summary: 'Write a concise executive summary (4-6 sentences) for a B2B IT proposal.',
  project_overview: 'Write a project overview covering business requirement, solution overview and objectives.',
  features: 'Generate 6-10 grouped feature bullets relevant to the modules implied by context.',
  scope: 'Produce SCOPE OF WORK with In Scope, Out of Scope, Assumptions, Dependencies as bullet arrays.',
  benefits: 'List 5-7 quantified business benefits.',
  implementation_plan: 'Outline 4-6 implementation phases with 1-line descriptions and duration in weeks.',
  commercial_notes: 'Write professional commercial notes covering payment milestones, support, AMC and renewal.',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );
    const body = (await req.json()) as ReqBody;
    if (!body.section_key) {
      return new Response(JSON.stringify({ error: 'section_key required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let ctx = '';
    if (body.source_type === 'lead' && body.source_id) {
      const { data } = await supabase.from('leads').select('*').eq('id', body.source_id).maybeSingle();
      if (data) ctx += `LEAD\nbusiness: ${data.business_name}\nservices: ${(data.interested_services||[]).join(', ')}\nremarks: ${data.remarks||''}\nexpected_amount: ${data.expected_amount||''}\ncity: ${data.city||''}\n`;
    } else if (body.source_type === 'deal' && body.source_id) {
      const { data } = await supabase.from('closures').select('*').eq('id', body.source_id).maybeSingle();
      if (data) ctx += `DEAL\ntitle: ${data.title}\nvalue: ${data.deal_value||data.amount}\nservices: ${(data.interested_services||[]).join(', ')}\nnotes: ${data.notes||''}\n`;
    } else if (body.source_type === 'prospect' && body.source_id) {
      const { data } = await supabase.from('prospects').select('*').eq('id', body.source_id).maybeSingle();
      if (data) ctx += `PROSPECT\nbusiness: ${data.business_name}\ndescription: ${data.description||''}\nservice_category: ${data.service_category||''}\n`;
    } else if (body.source_type === 'client' && body.source_id) {
      const { data } = await supabase.from('clients').select('*').eq('id', body.source_id).maybeSingle();
      if (data) ctx += `CLIENT\ncompany: ${data.company_name}\nindustry: ${data.industry||''}\nnotes: ${data.notes||''}\n`;
    }
    if (body.brief) ctx += `BRIEF\n${body.brief}\n`;
    if (body.client_name) ctx += `client_name: ${body.client_name}\n`;
    if (body.industry) ctx += `industry: ${body.industry}\n`;
    if (body.template) ctx += `template_type: ${body.template}\n`;
    if (!ctx) ctx = 'No specific context. Use sensible IT-services defaults.';

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY missing' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sysPrompt = SYS_PROMPTS[body.section_key] || 'Generate professional proposal content.';
    const ai = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: `You are a senior proposal writer at an enterprise B2B IT services firm. ${sysPrompt} Return clean JSON with shape: { "title": string, "body": string, "bullets": string[] }. No markdown fences.` },
          { role: 'user', content: ctx },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!ai.ok) {
      const t = await ai.text();
      return new Response(JSON.stringify({ error: `AI ${ai.status}`, detail: t }), {
        status: ai.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const data = await ai.json();
    const raw = data.choices?.[0]?.message?.content || '{}';
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch { parsed = { title: '', body: raw, bullets: [] }; }
    return new Response(JSON.stringify({ success: true, section: { ...parsed, ai_generated: true } }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
