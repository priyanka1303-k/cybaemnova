import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
};

interface CustomLeadPayload {
  // Required fields
  business_name: string;
  contact_person: string;
  mobile: string;
  
  // Optional fields
  email?: string;
  city?: string;
  client_category?: 'local_service' | 'clinic' | 'real_estate' | 'restaurant' | 'coaching' | 'manufacturer';
  interested_services?: string[];
  expected_amount?: number;
  expected_currency?: string;
  remarks?: string;
  
  // Source tracking
  source_name?: string;
  campaign_name?: string;
  ad_name?: string;
  external_id?: string;
  
  // Assignment override (admin only)
  assign_to?: string; // sales executive email or id
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed', allowed: ['POST'] }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Verify API key or Bearer token
    const apiKey = req.headers.get('x-api-key');
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.replace('Bearer ', '');
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    
    // Resolve tenant from inbound API key / bearer token
    const presentedKey = apiKey || bearerToken;
    if (!presentedKey) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', message: 'Missing x-api-key or Bearer token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: settings } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('integration_name', 'custom_api')
      .or(`api_key.eq.${presentedKey},webhook_secret.eq.${presentedKey}`)
      .maybeSingle();

    if (!settings) {
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'custom_api',
        action: 'lead_received',
        status: 'failed',
        request_payload: { ip: clientIP },
        error_message: 'Authentication failed',
      });

      return new Response(
        JSON.stringify({ error: 'Unauthorized', message: 'Invalid API key' }),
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

    // Check IP allowlist if configured
    const allowedIPs = (settings.settings as any)?.allowed_ips || [];
    if (allowedIPs.length > 0 && !allowedIPs.includes(clientIP) && !allowedIPs.includes('*')) {
      return new Response(
        JSON.stringify({ error: 'IP address not allowed' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload: CustomLeadPayload = await req.json();
    console.log('Received custom API lead:', JSON.stringify(payload));

    // Validate required fields
    const errors: string[] = [];
    if (!payload.business_name) errors.push('business_name is required');
    if (!payload.contact_person) errors.push('contact_person is required');
    if (!payload.mobile) errors.push('mobile is required');

    if (errors.length > 0) {
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'custom_api',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.external_id,
        request_payload: payload,
        error_message: errors.join(', '),
      });

      return new Response(
        JSON.stringify({ 
          error: 'Validation failed',
          errors,
          required_fields: ['business_name', 'contact_person', 'mobile'],
          optional_fields: ['email', 'city', 'client_category', 'interested_services', 'expected_amount', 'expected_currency', 'remarks', 'source_name', 'campaign_name', 'ad_name', 'external_id']
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate mobile format
    const cleanMobile = payload.mobile.replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'custom_api',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.external_id,
        request_payload: payload,
        error_message: 'Invalid mobile number format (minimum 10 digits)',
      });

      return new Response(
        JSON.stringify({ error: 'Invalid mobile number format (minimum 10 digits)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate client_category if provided
    const validCategories = ['local_service', 'clinic', 'real_estate', 'restaurant', 'coaching', 'manufacturer'];
    if (payload.client_category && !validCategories.includes(payload.client_category)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid client_category',
          valid_values: validCategories
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for duplicates
    const { data: duplicateId } = await supabase.rpc('check_duplicate_lead', { 
      mobile_number: cleanMobile 
    });

    // Get sales executive - either specified or round-robin
    let salesExecId: string | null = null;
    
    if (payload.assign_to) {
      // Try to find the specified sales executive
      const { data: assignee } = await supabase
        .from('profiles')
        .select('id')
        .or(`id.eq.${payload.assign_to},email.eq.${payload.assign_to}`)
        .single();
      
      if (assignee) {
        salesExecId = assignee.id;
      }
    }
    
    if (!salesExecId) {
      // Fall back to round-robin
      const { data } = await supabase.rpc('get_next_sales_executive');
      salesExecId = data;
    }

    if (!salesExecId) {
      console.log('No sales executives available for assignment');
      
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'custom_api',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.external_id,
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
        business_name: payload.business_name,
        contact_person: payload.contact_person,
        mobile: cleanMobile,
        email: payload.email,
        city: payload.city || 'Unknown',
        client_category: payload.client_category || 'local_service',
        lead_source: 'custom_api',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        expected_amount: payload.expected_amount,
        expected_currency: payload.expected_currency || 'INR',
        remarks: payload.remarks ? `${payload.source_name ? `[${payload.source_name}] ` : ''}${payload.remarks}` : payload.source_name,
        campaign_name: payload.campaign_name,
        ad_name: payload.ad_name,
        external_lead_id: payload.external_id,
        raw_source_payload: { ...payload, client_ip: clientIP },
      })
      .select()
      .single();

    if (leadError) {
      console.error('Lead creation error:', leadError);
      
      await supabase.from('lead_sync_logs').insert({
        integration_name: 'custom_api',
        action: 'lead_received',
        status: 'failed',
        external_lead_id: payload.external_id,
        request_payload: payload,
        error_message: leadError.message,
      });

      throw leadError;
    }

    console.log('Lead created successfully:', lead.id);

    // Log successful sync
    await supabase.from('lead_sync_logs').insert({
      integration_name: 'custom_api',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
      external_lead_id: payload.external_id,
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
      .eq('integration_name', 'custom_api');

    // Notify sales executive
    await supabase.from('notifications').insert({
      user_id: salesExecId,
      notification_type: 'sla_warning',
      title: `📥 New Lead${payload.source_name ? ` from ${payload.source_name}` : ''}`,
      message: `New lead "${payload.business_name}" received. Contact: ${payload.contact_person}`,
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
        data: {
          lead_id: lead.id,
          lead_number: lead.lead_number,
          is_duplicate: duplicateId != null,
          duplicate_of: duplicateId,
          assigned_to: salesExecId,
          status: 'new',
        }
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
      .eq('integration_name', 'custom_api');

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
