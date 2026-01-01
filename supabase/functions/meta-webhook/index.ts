import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface MetaLead {
  entry?: Array<{
    id: string;
    time: number;
    changes?: Array<{
      value?: {
        leadgen_id?: string;
        page_id?: string;
        form_id?: string;
        field_data?: Array<{
          name: string;
          values: string[];
        }>;
      };
    }>;
  }>;
  // Direct format
  leadgen_id?: string;
  field_data?: Array<{
    name: string;
    values: string[];
  }>;
}

Deno.serve(async (req) => {
  // Handle Facebook webhook verification
  if (req.method === 'GET') {
    const url = new URL(req.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('webhook_secret')
      .eq('integration_name', 'meta')
      .single();

    if (mode === 'subscribe' && token === settings?.webhook_secret) {
      console.log('Meta webhook verified');
      return new Response(challenge, { status: 200 });
    }

    return new Response('Forbidden', { status: 403 });
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('integration_name', 'meta')
      .single();

    if (!settings?.is_enabled) {
      console.log('Meta integration is disabled');
      return new Response(
        JSON.stringify({ error: 'Integration disabled' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload: MetaLead = await req.json();
    console.log('Received Meta lead:', JSON.stringify(payload));

    // Parse Meta lead format
    let fieldData: Array<{ name: string; values: string[] }> = [];
    let leadgenId = '';

    if (payload.entry && payload.entry[0]?.changes) {
      const change = payload.entry[0].changes[0];
      fieldData = change?.value?.field_data || [];
      leadgenId = change?.value?.leadgen_id || '';
    } else if (payload.field_data) {
      fieldData = payload.field_data;
      leadgenId = payload.leadgen_id || '';
    }

    const getFieldValue = (fieldName: string): string => {
      const field = fieldData.find(
        (f) => f.name.toLowerCase().includes(fieldName.toLowerCase())
      );
      return field?.values?.[0] || '';
    };

    const mobile = getFieldValue('phone') || getFieldValue('phone_number') || getFieldValue('mobile');
    const businessName = getFieldValue('company') || getFieldValue('business') || getFieldValue('company_name') || 'Unknown Business';
    const contactPerson = getFieldValue('full_name') || getFieldValue('name') || 'Unknown';
    const city = getFieldValue('city') || 'Unknown';
    const clientCategory = getFieldValue('category') || 'local_service';

    if (!mobile) {
      console.log('No mobile number found in lead');
      return new Response(
        JSON.stringify({ error: 'Mobile number required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for duplicates
    const { data: duplicateId } = await supabase.rpc('check_duplicate_lead', { mobile_number: mobile });

    // Get next sales executive via round-robin
    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive');

    if (!salesExecId) {
      console.log('No sales executives available for assignment');
      return new Response(
        JSON.stringify({ error: 'No sales executives available' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create the lead
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        business_name: businessName,
        contact_person: contactPerson,
        mobile: mobile,
        city: city,
        client_category: clientCategory as any,
        lead_source: 'meta',
        sales_executive_id: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        remarks: `Meta Lead ID: ${leadgenId}`,
      })
      .select()
      .single();

    if (leadError) throw leadError;

    console.log('Lead created successfully:', lead.id);

    // Notify if duplicate
    if (duplicateId) {
      await supabase.from('notifications').insert({
        user_id: salesExecId,
        notification_type: 'deal_closed' as any,
        title: '⚠️ Duplicate Lead Detected',
        message: `Lead "${businessName}" (${mobile}) already exists in the system.`,
        related_id: lead.id,
      });
    }

    return new Response(
      JSON.stringify({ success: true, leadId: lead.id, isDuplicate: duplicateId != null }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
