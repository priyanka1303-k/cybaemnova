// @ts-nocheck — Deno Edge Function (IDE errors are false positives)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret, x-hub-signature, x-hub-signature-256',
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
        field_data?: Array<{ name: string; values: string[] }>;
      };
    }>;
  }>;
  leadgen_id?: string;
  field_data?: Array<{ name: string; values: string[] }>;
}

Deno.serve(async (req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Facebook verification challenge (GET): match verify_token against ANY tenant's webhook_secret
  if (req.method === 'GET') {
    const url = new URL(req.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    if (mode === 'subscribe' && token) {
      const { data } = await supabase
        .from('lead_integration_settings')
        .select('id')
        .eq('integration_name', 'meta')
        .eq('webhook_secret', token)
        .maybeSingle();

      if (data) return new Response(challenge, { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let payload: any = {};
  let settings: any = null;

  try {
    payload = await req.json();
    console.log('Received Meta lead');

    // Parse Meta lead format
    let fieldData: Array<{ name: string; values: string[] }> = [];
    let leadgenId = '';
    let pageId = '';

    if (payload.entry && payload.entry[0]?.changes) {
      const change = payload.entry[0].changes[0];
      fieldData = change?.value?.field_data || [];
      leadgenId = change?.value?.leadgen_id || '';
      pageId = change?.value?.page_id || payload.entry[0].id || '';
    } else if (payload.field_data) {
      fieldData = payload.field_data;
      leadgenId = payload.leadgen_id || '';
    }

    // Resolve tenant: prefer webhook secret header, fall back to page_id in settings.settings.page_id
    const webhookSecret = req.headers.get('x-webhook-secret');

    if (webhookSecret) {
      const { data } = await supabase
        .from('lead_integration_settings')
        .select('*')
        .eq('integration_name', 'meta')
        .eq('webhook_secret', webhookSecret)
        .maybeSingle();
      settings = data;
    }

    if (!settings && pageId) {
      const { data } = await supabase
        .from('lead_integration_settings')
        .select('*')
        .eq('integration_name', 'meta')
        .contains('settings', { page_id: pageId })
        .maybeSingle();
      settings = data;
    }

    if (!settings) {
      console.log('No tenant settings matched (secret or page_id)');
      return new Response(JSON.stringify({ error: 'Unauthorized - Cannot resolve tenant' }), {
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

    const getFieldValue = (fieldName: string): string => {
      const field = fieldData.find((f) => f.name.toLowerCase().includes(fieldName.toLowerCase()));
      return field?.values?.[0] || '';
    };

    const mobile = getFieldValue('phone') || getFieldValue('phone_number') || getFieldValue('mobile');
    const businessName = getFieldValue('company') || getFieldValue('business') || getFieldValue('company_name') || 'Unknown Business';
    const contactPerson = getFieldValue('full_name') || getFieldValue('name') || 'Unknown';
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

    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        tenant_id: tenantId,
        business_name: businessName,
        contact_person: contactPerson,
        mobile,
        city,
        client_category: clientCategory as any,
        lead_source: 'meta',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        remarks: `Meta Lead ID: ${leadgenId} (page ${pageId})`,
      })
      .select()
      .single();

    if (leadError) throw leadError;

    // ─────────── Form submission linking ───────────
    try {
      const { data: form } = await supabase
        .from('dm_lead_forms')
        .select('id, submission_count')
        .eq('tenant_id', tenantId)
        .or('form_name.eq.Meta Ads,form_name.eq.Meta,form_name.eq.Facebook Ads')
        .maybeSingle();

      if (form) {
        await supabase.from('dm_lead_form_submissions').insert({
          tenant_id: tenantId,
          form_id: form.id,
          form_data: payload as any,
          source_platform: 'meta',
          converted_to_prospect: true,
          prospect_id: lead.id,
        });

        await supabase
          .from('dm_lead_forms')
          .update({ submission_count: (form.submission_count || 0) + 1 })
          .eq('id', form.id);
          
        console.log('Linked Meta webhook lead to dm_lead_forms:', form.id);
      }
    } catch (err: any) {
      console.error('Failed to link Meta lead to form:', err.message);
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

    // Insert sync log on success
    await supabase.from('lead_sync_logs').insert({
      tenant_id: tenantId,
      integration_name: 'meta',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
      external_lead_id: leadgenId,
      request_payload: payload,
      is_duplicate: duplicateId != null,
    });

    // Update integration setting sync status
    await supabase
      .from('lead_integration_settings')
      .update({
        last_sync_at: new Date().toISOString(),
        last_sync_status: 'success',
        error_message: null,
      })
      .eq('id', settings.id);

    return new Response(
      JSON.stringify({ success: true, leadId: lead.id, isDuplicate: duplicateId != null }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';

    try {
      const tenantId = settings?.tenant_id;
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId || null,
        integration_name: 'meta',
        action: 'lead_received',
        status: 'failed',
        request_payload: payload,
        error_message: message,
      });

      if (settings?.id) {
        await supabase
          .from('lead_integration_settings')
          .update({
            last_sync_at: new Date().toISOString(),
            last_sync_status: 'error',
            error_message: message,
          })
          .eq('id', settings.id);
      }
    } catch (logErr) {
      console.error('Failed to log error to database:', logErr);
    }

    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
