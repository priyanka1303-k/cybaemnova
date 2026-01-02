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
  formResponse: Array<{
    questionId: string;
    question: string;
    answer: string;
  }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Verify webhook secret
    const webhookSecret = req.headers.get('x-webhook-secret');
    
    const { data: settings } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('integration_name', 'linkedin')
      .single();

    if (!settings?.is_enabled) {
      console.log('LinkedIn integration is disabled');
      return new Response(
        JSON.stringify({ error: 'Integration disabled' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (webhookSecret !== settings.webhook_secret) {
      console.log('Invalid webhook secret');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload: LinkedInLead = await req.json();
    console.log('Received LinkedIn lead:', JSON.stringify(payload));

    // Parse lead data from LinkedIn format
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
      console.log('No mobile number or email found in lead');
      
      // Log the failed attempt
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: 'No contact information (mobile/email) found',
      });

      return new Response(
        JSON.stringify({ error: 'Contact information required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for duplicates using mobile or email
    let duplicateId = null;
    if (mobile) {
      const { data } = await supabase.rpc('check_duplicate_lead', { mobile_number: mobile });
      duplicateId = data;
    }

    // Get next sales executive via round-robin
    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive');

    if (!salesExecId) {
      console.log('No sales executives available for assignment');
      
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: 'No sales executives available for assignment',
      });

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
        mobile: mobile || 'N/A',
        email: email,
        city: city,
        client_category: 'local_service',
        lead_source: 'linkedin',
        sales_executive_id: salesExecId,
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
      console.error('Lead creation error:', leadError);
      
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'linkedin',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.leadId,
        request_payload: payload,
        error_message: leadError.message,
      });

      throw leadError;
    }

    console.log('Lead created successfully:', lead.id);

    // Log successful sync
    await supabase.from('lead_sync_logs').insert({
      integration_name: 'linkedin',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
      external_lead_id: payload.leadId,
      request_payload: payload,
      is_duplicate: duplicateId != null,
    });

    // Update last sync
    await supabase
      .from('lead_integration_settings')
      .update({ 
        last_sync_at: new Date().toISOString(),
        last_sync_status: 'success',
        error_message: null,
      })
      .eq('integration_name', 'linkedin');

    // Notify sales executive
    await supabase.from('notifications').insert({
      user_id: salesExecId,
      notification_type: 'sla_warning',
      title: '🔗 New LinkedIn Lead',
      message: `New lead "${businessName}" from LinkedIn. Contact: ${contactPerson}`,
      related_id: lead.id,
    });

    // Notify if duplicate
    if (duplicateId) {
      await supabase.from('notifications').insert({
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
    
    // Update integration status
    await supabase
      .from('lead_integration_settings')
      .update({ 
        last_sync_status: 'failed',
        error_message: message,
      })
      .eq('integration_name', 'linkedin');

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
