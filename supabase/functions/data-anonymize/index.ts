import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: authError } = await supabase.auth.getClaims(token);
    if (authError || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { scope, preserveStructure, maskFinancials } = await req.json();
    const recordsAnonymized: Record<string, number> = {};
    const tablesProcessed: string[] = [];

    // Anonymize clients
    if (scope === 'clients' || scope === 'full') {
      const { data: clients } = await supabase.from('clients').select('id').limit(1000);
      if (clients) {
        for (let i = 0; i < clients.length; i++) {
          await supabase.from('clients').update({
            business_name: `Demo Company ${String(i + 1).padStart(3, '0')}`,
            contact_person: `Demo Contact ${i + 1}`,
            mobile: `+1555000${String(i + 1).padStart(4, '0')}`,
            email: `demo${i + 1}@demomail.com`,
            address: '123 Demo Street, Demo City',
          }).eq('id', clients[i].id);
        }
        recordsAnonymized['clients'] = clients.length;
        tablesProcessed.push('clients');
      }
    }

    // Anonymize leads
    if (scope === 'contacts' || scope === 'full') {
      const { data: leads } = await supabase.from('leads').select('id').limit(1000);
      if (leads) {
        for (let i = 0; i < leads.length; i++) {
          await supabase.from('leads').update({
            business_name: `Demo Business ${String(i + 1).padStart(3, '0')}`,
            contact_person: `Demo Person ${i + 1}`,
            mobile: `+1555100${String(i + 1).padStart(4, '0')}`,
            email: `lead${i + 1}@demomail.com`,
            remarks: 'Demo lead for training purposes',
          }).eq('id', leads[i].id);
        }
        recordsAnonymized['leads'] = leads.length;
        tablesProcessed.push('leads');
      }
    }

    // Anonymize AI prospects
    if (scope === 'full') {
      const { data: prospects } = await supabase.from('ai_prospects').select('id').limit(1000);
      if (prospects) {
        for (let i = 0; i < prospects.length; i++) {
          await supabase.from('ai_prospects').update({
            company_name: `Demo Prospect ${String(i + 1).padStart(3, '0')}`,
            primary_contact_name: `Demo Contact ${i + 1}`,
            primary_contact_email: `prospect${i + 1}@demomail.com`,
            primary_contact_phone: `+1555200${String(i + 1).padStart(4, '0')}`,
            ai_research_summary: 'Demo prospect data for training.',
          }).eq('id', prospects[i].id);
        }
        recordsAnonymized['ai_prospects'] = prospects.length;
        tablesProcessed.push('ai_prospects');
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        tablesProcessed,
        recordsAnonymized,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Anonymization error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
