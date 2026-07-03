// @ts-nocheck — Deno Edge Function (IDE errors are false positives)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
};

interface GoogleAdsLead {
  lead_id: string;
  campaign_id?: string;
  ad_group_id?: string;
  form_id?: string;
  google_key?: string;
  gclid?: string;
  api_version?: string;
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

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  let payload: any = {};
  let settings: any = null;

  try {
    payload = await req.json().catch(() => ({} as any));
    console.log('Google Ads webhook received', { leadId: payload.lead_id, hasKey: !!payload.google_key });

    // Google Ads sends the key in the JSON body as `google_key`.
    // Also accept a header for manual/Zapier setups.
    const webhookSecret =
      payload.google_key ||
      req.headers.get('x-webhook-secret') ||
      req.headers.get('x-nova-secret') ||
      '';

    if (!webhookSecret) {
      return json({ error: 'Unauthorized - Missing google_key' }, 401);
    }

    const { data: settingsData } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('integration_name', 'google_ads')
      .or(`webhook_secret.eq.${webhookSecret},api_key.eq.${webhookSecret}`)
      .maybeSingle();

    settings = settingsData;

    if (!settings) return json({ error: 'Unauthorized - Invalid key' }, 401);
    if (!settings.is_enabled) return json({ error: 'Integration disabled' }, 403);

    const tenantId: string = settings.tenant_id;
    if (!tenantId) return json({ error: 'Integration not tenant-scoped' }, 500);

    const getFieldValue = (columnName: string): string => {
      const field = payload.user_column_data?.find(
        (col: any) =>
          col.column_name?.toLowerCase().includes(columnName.toLowerCase()) ||
          col.column_id?.toLowerCase().includes(columnName.toLowerCase()),
      );
      return field?.string_value || '';
    };

    // ─────────── Field extraction ───────────
    const mobile = getFieldValue('phone') || getFieldValue('mobile');
    const email = getFieldValue('email');
    const businessName = getFieldValue('company') || getFieldValue('business') || 'Unknown Business';
    const contactPerson = getFieldValue('name') || getFieldValue('full_name') || 'Unknown';
    const city = getFieldValue('city') || 'Unknown';
    const clientCategory = getFieldValue('category') || 'local_service';
    const device = getFieldValue('device') || null;
    const location = getFieldValue('location') || getFieldValue('region') || city || null;
    const keyword = getFieldValue('keyword') || null;
    const externalCampaignId = payload.campaign_id || null;
    const externalAdGroupId = payload.ad_group_id || null;
    const gclid = payload.gclid || getFieldValue('gclid') || null;
    const externalLeadId = payload.lead_id || null;

    // Google Ads "Send test data" pings with sample/empty fields — respond 200 OK
    // so their UI accepts the webhook. Do not create a lead for test payloads.
    const isTest =
      !mobile && !email && !payload.user_column_data?.length ||
      payload.lead_id === 'TEST_LEAD_ID' ||
      (payload as any).is_test === true;

    if (isTest) {
      console.log('Google Ads test ping accepted');
      return json({ success: true, test: true, message: 'Webhook verified' });
    }

    if (!mobile && !email) {
      // Still return 200 so Google keeps the webhook — log for follow-up.
      console.warn('Google Ads lead missing mobile/email', payload);
      return json({ success: true, skipped: true, reason: 'missing_contact' });
    }

    // ─────────── Duplicate detection ───────────
    // 1. Exact external Google Ads Lead ID match — hard block
    if (externalLeadId) {
      const { data: existing } = await supabase
        .from('marketing_leads')
        .select('id, converted_to_lead_id')
        .eq('tenant_id', tenantId)
        .eq('lead_source', 'google_ads')
        .eq('external_lead_id', externalLeadId)
        .maybeSingle();
      if (existing) {
        console.log('Skip duplicate external_lead_id', externalLeadId);
        return json({ success: true, deduplicated: true, marketingLeadId: existing.id, leadId: existing.converted_to_lead_id });
      }
    }

    // 2. Fuzzy match by mobile (via existing rpc) → link as duplicate but still record marketing lead
    let duplicateId: string | null = null;
    if (mobile) {
      const { data } = await supabase.rpc('check_duplicate_lead_tenant', {
        p_mobile: mobile,
        p_tenant_id: tenantId,
      });
      duplicateId = (data as string) || null;
    }

    // ─────────── Attribution: resolve internal ad_campaign_id ───────────
    let internalCampaignId: string | null = null;
    let campaignName: string | null = null;
    if (externalCampaignId) {
      const { data: adCampaign } = await supabase
        .from('ad_campaigns')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('platform', 'google_ads')
        .eq('external_campaign_id', externalCampaignId)
        .maybeSingle();
      if (adCampaign) {
        internalCampaignId = adCampaign.id;
        campaignName = adCampaign.name;
      }
    }

    // ─────────── Assignment ───────────
    const { data: salesExecId } = await supabase.rpc('get_next_sales_executive_for_tenant', {
      p_tenant_id: tenantId,
    });
    if (!salesExecId) return json({ error: 'No sales executives available' }, 500);

    // ─────────── CRM Lead ───────────
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .insert({
        tenant_id: tenantId,
        business_name: businessName,
        contact_person: contactPerson,
        mobile: mobile || null,
        email: email || null,
        city,
        client_category: clientCategory as any,
        lead_source: 'google_ads',
        assigned_to: salesExecId,
        is_duplicate: duplicateId != null,
        duplicate_of: duplicateId,
        external_lead_id: externalLeadId,
        campaign_name: campaignName || externalCampaignId,
        ad_name: keyword || externalAdGroupId,
        source_channel_detail: [device, location].filter(Boolean).join(' · ') || null,
        raw_source_payload: payload as any,
        remarks: `Google Ads Lead ID: ${externalLeadId} · Campaign: ${campaignName || externalCampaignId || '—'}`,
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
        .eq('form_name', 'Google Ads')
        .maybeSingle();

      if (form) {
        await supabase.from('dm_lead_form_submissions').insert({
          tenant_id: tenantId,
          form_id: form.id,
          form_data: payload as any,
          source_platform: 'google_ads',
          converted_to_prospect: true,
          prospect_id: lead.id,
        });

        await supabase
          .from('dm_lead_forms')
          .update({ submission_count: (form.submission_count || 0) + 1 })
          .eq('id', form.id);
          
        console.log('Linked Google Ads webhook lead to dm_lead_forms:', form.id);
      }
    } catch (err: any) {
      console.error('Failed to link Google Ads lead to form:', err.message);
    }

    // ─────────── Marketing Lead (attribution mirror) ───────────
    const { data: mLead, error: mErr } = await supabase
      .from('marketing_leads')
      .insert({
        tenant_id: tenantId,
        lead_name: contactPerson,
        email: email || null,
        phone: mobile || null,
        company_name: businessName,
        lead_source: 'google_ads',
        utm_source: 'google',
        utm_medium: 'cpc',
        utm_campaign: campaignName || externalCampaignId || null,
        utm_term: keyword,
        utm_content: externalAdGroupId,
        device,
        location,
        gclid,
        keyword,
        ad_group_external_id: externalAdGroupId,
        campaign_external_id: externalCampaignId,
        ad_campaign_id: internalCampaignId,
        external_lead_id: externalLeadId,
        status: 'new',
        lead_score: 20,
        score_breakdown: { source: 'google_ads', base: 20, has_keyword: !!keyword, has_gclid: !!gclid },
        assigned_to: salesExecId,
        converted_to_lead_id: lead.id,
        notes: `Google Ads Lead ID: ${externalLeadId}${payload.form_id ? ` | Form: ${payload.form_id}` : ''}`,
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
        metadata: {
          source: 'google_ads',
          campaign_external_id: externalCampaignId,
          ad_group_external_id: externalAdGroupId,
          form_id: payload.form_id,
          keyword,
          device,
          location,
          gclid,
        },
      });
    }

    if (duplicateId) {
      await supabase.from('notifications').insert({
        tenant_id: tenantId,
        user_id: salesExecId,
        notification_type: 'deal_closed' as any,
        title: '⚠️ Duplicate Google Ads Lead',
        message: `Lead "${businessName}" (${mobile || email}) already exists.`,
        related_id: lead.id,
      });
    }

    // Insert sync log on success
    await supabase.from('lead_sync_logs').insert({
      tenant_id: tenantId,
      integration_name: 'google_ads',
      action: 'lead_received',
      status: 'success',
      lead_id: lead.id,
      external_lead_id: externalLeadId,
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

    return json({
      success: true,
      leadId: lead.id,
      marketingLeadId: mLead?.id,
      isDuplicate: duplicateId != null,
      attribution: {
        campaign_external_id: externalCampaignId,
        ad_group_external_id: externalAdGroupId,
        internal_campaign_id: internalCampaignId,
        keyword,
        device,
        location,
      },
    });
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';

    try {
      const tenantId = settings?.tenant_id;
      await supabase.from('lead_sync_logs').insert({
        tenant_id: tenantId || null,
        integration_name: 'google_ads',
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

    return json({ error: message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
