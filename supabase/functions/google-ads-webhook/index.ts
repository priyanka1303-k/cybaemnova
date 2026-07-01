import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface GoogleAdsLead {
  lead_id: string;
  campaign_id?: string;
  form_id?: string;
  user_column_data: Array<{
    column_id: string;
    string_value?: string;
    column_name?: string;
  }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Resolve tenant from webhook secret
    const webhookSecret = req.headers.get('x-webhook-secret');
    if (!webhookSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized - Missing x-webhook-secret' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('integration_name', 'google_ads')
      .eq('webhook_secret', webhookSecret)
      .maybeSingle();

    if (!settings) {
      return new Response(JSON.stringify({ error: 'Unauthorized - Invalid webhook secret' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!settings.is_enabled) {
      return new Response(JSON.stringify({ error: 'Integration disabled' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const tenantId: string = settings.tenant_id;
    if (!tenantId) {
      return new Response(JSON.stringify({ error: 'Integration not tenant-scoped' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload: GoogleAdsLead = await req.json();
    console.log('Received Google Ads lead for tenant', tenantId);

    const getFieldValue = (columnName: string): string => {
      const field = payload.user_column_data?.find(
        (col) => col.column_name?.toLowerCase().includes(columnName.toLowerCase()) ||
                 col.column_id?.toLowerCase().includes(columnName.toLowerCase())
      );
      return field?.string_value || '';
    };

    const mobile = getFieldValue('phone') || getFieldValue('mobile');
    const businessName = getFieldValue('company') || getFieldValue('business') || 'Unknown Business';
    const contactPerson = getFieldValue('name') || getFieldValue('full_name') || 'Unknown';
    const city = getFieldValue('city') || 'Unknown';
    const clientCategory = getFieldValue('category') || 'local_service';

    if (!mobile) {
      return new Response(JSON.stringify({ error: 'Mobile number required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: duplicateId } = await supabase.rpc('check_duplicate_lead_tenant', {
      p_mobile: mobile, p_tenant_id: tenantId,
    });

    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive_for_tenant', {
      p_tenant_id: tenantId,
    });

    if (!salesExecId) {
      return new Response(JSON.stringify({ error: 'No sales executives available' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const email = getFieldValue('email');

    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        tenant_id: tenantId,
        business_name: businessName,
        contact_person: contactPerson,
        mobile,
        city,
        client_category: clientCategory as any,
        lead_source: 'google_ads',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        remarks: `Google Ads Lead ID: ${payload.lead_id}`,
      })
      .select()
      .single();

    if (leadError) throw leadError;

    // Mirror into marketing_leads so Marketing Dashboard, Lead Sources,
    // and Marketing Leads list stay in sync with the same source.
    const { data: mLead, error: mErr } = await supabase
      .from('marketing_leads')
      .insert({
        tenant_id: tenantId,
        lead_name: contactPerson,
        email: email || null,
        phone: mobile,
        company_name: businessName,
        lead_source: 'google_ads',
        utm_source: 'google',
        utm_medium: 'cpc',
        utm_campaign: payload.campaign_id || null,
        status: 'new',
        lead_score: 20,
        score_breakdown: { source: 'google_ads', base: 20 },
        assigned_to: salesExecId,
        converted_to_lead_id: lead.id,
        notes: `Google Ads Lead ID: ${payload.lead_id}${payload.form_id ? ` | Form: ${payload.form_id}` : ''}`,
      })
      .select('id')
      .maybeSingle();

    if (mErr) {
      console.error('marketing_leads insert failed:', mErr.message);
    } else if (mLead) {
      await supabase.from('marketing_lead_events').insert({
        tenant_id: tenantId,
        marketing_lead_id: mLead.id,
        event_type: 'lead_captured',
        score_impact: 20,
        metadata: { source: 'google_ads', campaign_id: payload.campaign_id, form_id: payload.form_id },
      });
    }

    if (duplicateId) {
      await supabase.from('notifications').insert({
        tenant_id: tenantId,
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
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
