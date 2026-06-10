import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface LinkedInLead {
  leadId: string;
  formId?: string;
  campaignId?: string;
  campaignName?: string;
  formName?: string;
  submittedAt?: string;
  formResponse: Array<{ questionId: string; question: string; answer: string }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    // Resolve tenant from webhook secret
    const webhookSecret = req.headers.get('x-webhook-secret');
    if (!webhookSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized - Missing x-webhook-secret' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: settings } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('integration_name', 'linkedin')
      .or(`webhook_secret.eq.${webhookSecret},api_key.eq.${webhookSecret}`)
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

    const payload: LinkedInLead = await req.json();
    console.log('Received LinkedIn lead for tenant', tenantId);

    const getAnswerValue = (questionKeywords: string[]): string => {
      for (const keyword of questionKeywords) {
        const response = payload.formResponse?.find(
          (r) => r.question?.toLowerCase().includes(keyword.toLowerCase())
        );
        if (response?.answer) return response.answer;
      }
      return '';
    };

    const mobile = getAnswerValue(['phone', 'mobile', 'contact number']);
    const email = getAnswerValue(['email', 'e-mail']);
    const businessName = getAnswerValue(['company', 'business', 'organization']) || 'Unknown Business';
    const contactPerson = getAnswerValue(['name', 'full name']) || 'Unknown';
    const city = getAnswerValue(['city', 'location']) || 'Unknown';
    const expectedAmount = parseFloat(getAnswerValue(['budget', 'amount', 'value'])) || undefined;

    if (!mobile && !email) {
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId,
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: 'No contact information (mobile/email) found',
      });
      return new Response(JSON.stringify({ error: 'Contact information required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let duplicateId: string | null = null;
    if (mobile) {
      const { data } = await supabase.rpc('check_duplicate_lead_tenant', {
        p_mobile: mobile, p_tenant_id: tenantId,
      });
      duplicateId = data;
    }

    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive_for_tenant', {
      p_tenant_id: tenantId,
    });

    if (!salesExecId) {
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId,
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: 'No sales executives available for assignment',
      });
      return new Response(JSON.stringify({ error: 'No sales executives available' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        tenant_id: tenantId,
        business_name: businessName,
        contact_person: contactPerson,
        mobile: mobile || 'N/A',
        email,
        city,
        client_category: 'local_service',
        lead_source: 'linkedin',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        expected_amount: expectedAmount,
        campaign_name: payload.campaignName,
        ad_name: payload.formName,
        external_lead_id: payload.leadId,
        raw_source_payload: payload,
        remarks: `LinkedIn Lead ID: ${payload.leadId}`,
      })
      .select()
      .single();

    if (leadError) {
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId,
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: leadError.message,
      });
      throw leadError;
    }

    await supabase.from('lead_sync_logs').insert({
      tenant_id: tenantId,
      integration_name: 'linkedin',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
      external_lead_id: payload.leadId,
      request_payload: payload,
      is_duplicate: duplicateId != null,
    });

    await supabase
      .from('lead_integration_settings')
      .update({
        last_sync_at: new Date().toISOString(),
        last_sync_status: 'success',
        error_message: null,
      })
      .eq('id', settings.id);

    await supabase.from('notifications').insert({
      tenant_id: tenantId,
      user_id: salesExecId,
      notification_type: 'sla_warning',
      title: '🔗 New LinkedIn Lead',
      message: `New lead "${businessName}" from LinkedIn. Contact: ${contactPerson}`,
      related_id: lead.id,
    });

    if (duplicateId) {
      await supabase.from('notifications').insert({
        tenant_id: tenantId,
        user_id: salesExecId,
        notification_type: 'deal_closed',
        title: '⚠️ Duplicate Lead Detected',
        message: `Lead "${businessName}" already exists in the system.`,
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
