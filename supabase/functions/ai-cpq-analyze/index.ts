// AI CPQ Analyze: pulls lead/prospect context, generates structured requirement analysis,
// recommended cost components, and 3-tier pricing (competitive / recommended / premium).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ReqBody {
  source_type?: 'lead' | 'prospect' | 'manual';
  source_id?: string;
  manual?: {
    title?: string;
    industry?: string;
    project_type?: string;
    user_count?: number;
    support_model?: string;
    notes?: string;
    budget?: number;
  };
  currency?: string;
}

const TOOL = {
  type: 'function',
  function: {
    name: 'cpq_analysis',
    description: 'Return structured CPQ analysis with cost components and pricing tiers',
    parameters: {
      type: 'object',
      properties: {
        analysis: {
          type: 'object',
          properties: {
            industry: { type: 'string' },
            project_type: { type: 'string' },
            complexity: { type: 'string', enum: ['low', 'medium', 'high'] },
            user_count: { type: 'number' },
            support_model: { type: 'string' },
            infra: { type: 'string' },
            timeline_months: { type: 'number' },
            summary: { type: 'string' },
          },
          required: ['industry', 'project_type', 'complexity', 'summary'],
        },
        cost_components: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                enum: ['manpower', 'hardware', 'software', 'cloud', 'support', 'amc', 'licensing', 'travel', 'other'],
              },
              description: { type: 'string' },
              unit: { type: 'string' },
              quantity: { type: 'number' },
              unit_cost: { type: 'number' },
              markup_percent: { type: 'number' },
            },
            required: ['category', 'description', 'quantity', 'unit_cost', 'markup_percent'],
          },
        },
        pricing: {
          type: 'object',
          properties: {
            market_average: { type: 'number' },
            competitive: { type: 'number' },
            recommended: { type: 'number' },
            premium: { type: 'number' },
            recommended_margin_percent: { type: 'number' },
            confidence_percent: { type: 'number' },
            reasoning: { type: 'string' },
          },
          required: ['competitive', 'recommended', 'premium', 'reasoning'],
        },
        proposal_outline: {
          type: 'object',
          properties: {
            scope: { type: 'array', items: { type: 'string' } },
            deliverables: { type: 'array', items: { type: 'string' } },
            sla: { type: 'array', items: { type: 'string' } },
            payment_milestones: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      required: ['analysis', 'cost_components', 'pricing'],
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(url, key);
    const body = (await req.json()) as ReqBody;

    let context = '';
    if (body.source_type === 'lead' && body.source_id) {
      const { data: lead } = await supabase.from('leads').select('*').eq('id', body.source_id).maybeSingle();
      if (lead) {
        context += `LEAD\nbusiness: ${lead.business_name}\ncontact: ${lead.contact_person}\ncity: ${lead.city}\n`;
        context += `services: ${(lead.interested_services || []).join(', ')}\nremarks: ${lead.remarks || ''}\n`;
        context += `expected_amount: ${lead.expected_amount || 'n/a'}\n`;
      }
    } else if (body.source_type === 'prospect' && body.source_id) {
      const { data: p } = await supabase.from('prospects').select('*').eq('id', body.source_id).maybeSingle();
      if (p) {
        context += `PROSPECT\nbusiness: ${p.business_name}\ndescription: ${p.description || ''}\nnotes: ${p.notes || ''}\n`;
        context += `service_category: ${p.service_category || ''}\nintent: ${p.intent_signal || ''}\n`;
      }
    }
    if (body.manual) {
      context += `MANUAL_INTAKE\n${JSON.stringify(body.manual, null, 2)}\n`;
    }
    if (!context) context = 'No specific context provided. Use general IT services assumptions.';

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY missing' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ai = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are a sales engineering AI for an IT services company. Given a lead/prospect/intake, output a structured CPQ analysis: requirement analysis, recommended cost components (manpower, hardware, software, cloud, support, amc, licensing, travel), and 3 pricing tiers. Use realistic INR rates unless currency specified. Keep cost line items practical (5-12 lines).`,
          },
          { role: 'user', content: `Currency: ${body.currency || 'INR'}\n\n${context}` },
        ],
        tools: [TOOL],
        tool_choice: { type: 'function', function: { name: 'cpq_analysis' } },
      }),
    });

    if (!ai.ok) {
      const t = await ai.text();
      return new Response(JSON.stringify({ error: `AI gateway: ${ai.status}`, detail: t }), {
        status: ai.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const data = await ai.json();
    const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) {
      return new Response(JSON.stringify({ error: 'no tool_call' }), { status: 502, headers: corsHeaders });
    }
    const parsed = JSON.parse(args);
    return new Response(JSON.stringify({ success: true, ...parsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
