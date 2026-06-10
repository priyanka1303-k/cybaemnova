import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
};

interface WebsiteLeadPayload {
  business_name: string;
  contact_person: string;
  mobile: string;
  email?: string;
  city?: string;
  client_category?: string;
  interested_services?: string[];
  expected_amount?: number;
  expected_currency?: string;
  remarks?: string;
  source_url?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Verify API key
    const apiKey = req.headers.get('x-api-key');
    const origin = req.headers.get('origin') || req.headers.get('referer') || '';
    
    // Resolve tenant from inbound API key (per-tenant settings)
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Missing x-api-key' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: settings } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('integration_name', 'website')
      .or(`api_key.eq.${apiKey},webhook_secret.eq.${apiKey}`)
      .maybeSingle();

    if (!settings) {
      console.log('No tenant settings match this API key');
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Invalid API key' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!settings.is_enabled) {
      return new Response(
        JSON.stringify({ error: 'Integration disabled' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const tenantId: string = settings.tenant_id;
    if (!tenantId) {
      return new Response(
        JSON.stringify({ error: 'Integration not tenant-scoped' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check allowed origins if configured
    const allowedOrigins = (settings.settings as any)?.allowed_origins || [];
    if (allowedOrigins.length > 0 && origin) {
      const isAllowed = allowedOrigins.some((allowed: string) =>
        origin.includes(allowed) || allowed === '*'
      );
      if (!isAllowed) {
        return new Response(
          JSON.stringify({ error: 'Origin not allowed' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const payload: WebsiteLeadPayload = await req.json();
    console.log('Received website lead:', JSON.stringify(payload));

    // Validate required fields
    if (!payload.business_name || !payload.contact_person || !payload.mobile) {
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'website',
        action: 'lead_received',
        status: 'failed',
        request_payload: payload,
        error_message: 'Missing required fields: business_name, contact_person, mobile',
      });

      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields',
          required: ['business_name', 'contact_person', 'mobile']
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate mobile format
    const cleanMobile = payload.mobile.replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'website',
        action: 'lead_received',
        status: 'failed',
        request_payload: payload,
        error_message: 'Invalid mobile number format',
      });

      return new Response(
        JSON.stringify({ error: 'Invalid mobile number format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for duplicates (tenant-scoped)
    const { data: duplicateId } = await supabase.rpc('check_duplicate_lead_tenant', {
      p_mobile: cleanMobile,
      p_tenant_id: tenantId,
    });

    // Get next sales executive (tenant-scoped)
    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive_for_tenant', {
      p_tenant_id: tenantId,
    });

    if (!salesExecId) {
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId,
        integration_name: 'website',
        action: 'lead_received',
        status: 'failed',
        request_payload: payload,
        error_message: 'No sales executives available for assignment',
      });

      return new Response(
        JSON.stringify({ error: 'No sales executives available' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const campaignName = [payload.utm_source, payload.utm_medium, payload.utm_campaign]
      .filter(Boolean)
      .join(' | ') || undefined;

    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        tenant_id: tenantId,
        business_name: payload.business_name,
        contact_person: payload.contact_person,
        mobile: cleanMobile,
        email: payload.email,
        city: payload.city || 'Unknown',
        client_category: (payload.client_category as any) || 'local_service',
        lead_source: 'website',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        expected_amount: payload.expected_amount,
        expected_currency: payload.expected_currency || 'INR',
        remarks: payload.remarks,
        campaign_name: campaignName,
        ad_name: payload.source_url,
        raw_source_payload: { ...payload, origin },
      })
      .select()
      .single();

    if (leadError) {
      console.error('Lead creation error:', leadError);
      
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'website',
        action: 'lead_received',
        status: 'failed',
        request_payload: payload,
        error_message: leadError.message,
      });

      throw leadError;
    }

    console.log('Lead created successfully:', lead.id);

    // Trigger email notification to admins and branch managers
    await supabase.functions.invoke('notify-new-lead', {
      body: {
        lead_id: lead.id,
        business_name: payload.business_name,
        contact_person: payload.contact_person,
        mobile: cleanMobile,
        city: payload.city,
        lead_source: 'website',
        created_by_user_id: salesExecId,
      },
    }).catch(err => console.error('Notification error:', err));

    // Log successful sync
    await supabase.from('lead_sync_logs').insert({
      integration_name: 'website',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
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
      .eq('integration_name', 'website');

    // Notify sales executive
    await supabase.from('notifications').insert({
      user_id: salesExecId,
      notification_type: 'sla_warning',
      title: '🌐 New Website Lead',
      message: `New lead "${payload.business_name}" from website. Contact: ${payload.contact_person}`,
      related_id: lead.id,
    });

    // Notify if duplicate
    if (duplicateId) {
      await supabase.from('notifications').insert({
        user_id: salesExecId,
        notification_type: 'deal_closed',
        title: '⚠️ Duplicate Lead Detected',
        message: `Lead "${payload.business_name}" already exists in the system.`,
        related_id: lead.id,
      });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        leadId: lead.id, 
        leadNumber: lead.lead_number,
        isDuplicate: duplicateId != null,
        assignedTo: salesExecId,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    
    await supabase
      .from('lead_integration_settings')
      .update({ 
        last_sync_status: 'failed',
        error_message: message,
      })
      .eq('integration_name', 'website');

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
