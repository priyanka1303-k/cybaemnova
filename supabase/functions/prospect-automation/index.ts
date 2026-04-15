import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

/* ── Signature HTML generator (mirrors client-side logic) ── */
function buildSignatureHtml(sig: any, branding: any): string {
  const color = sig.brand_color || branding?.primary_color || '#0A66C2';
  const font = sig.font_family || branding?.font_family || 'Inter';
  const layout = sig.layout_style || 'modern';
  const name = sig.display_name || '';
  const designation = sig.designation || '';
  const phone = sig.phone || '';
  const email = sig.email || '';
  const website = sig.website || '';
  const logoUrl = sig.logo_url || branding?.logo_url || '';

  if (layout === 'compact') {
    return `<div style="font-family:${font},Arial,sans-serif;font-size:12px;color:#555;margin-top:20px;border-top:1px solid #e5e7eb;padding-top:10px"><strong style="color:${color}">${name}</strong>${designation ? ` · ${designation}` : ''}${phone ? ` · 📞 ${phone}` : ''}${email ? ` · ${email}` : ''}${website ? ` · ${website}` : ''}</div>`;
  }

  if (layout === 'classic') {
    const lines: string[] = [];
    lines.push('Best Regards,');
    if (name) lines.push(`<strong>${name}</strong>`);
    if (designation) lines.push(designation);
    if (phone) lines.push(`📞 ${phone}`);
    if (email) lines.push(`✉ ${email}`);
    if (website) lines.push(`🌐 ${website}`);
    return `<div style="font-family:${font},Arial,sans-serif;font-size:13px;color:#555;margin-top:24px">${lines.join('<br/>')}</div>`;
  }

  // Modern layout
  return `<table style="font-family:${font},Arial,sans-serif;font-size:13px;color:#555;margin-top:28px;border-top:2px solid ${color};padding-top:14px" cellpadding="0" cellspacing="0"><tr>${logoUrl ? `<td style="padding-right:14px;vertical-align:top"><img src="${logoUrl}" alt="" style="width:52px;height:52px;border-radius:10px;object-fit:contain" /></td>` : ''}<td style="vertical-align:top"><div style="font-weight:700;font-size:15px;color:${color}">${name}</div>${designation ? `<div style="font-size:12px;color:#888;margin-top:3px">${designation}</div>` : ''}${phone ? `<div style="font-size:12px;margin-top:5px">📞 ${phone}</div>` : ''}${email ? `<div style="font-size:12px">✉ ${email}</div>` : ''}${website ? `<div style="font-size:12px">🌐 ${website}</div>` : ''}</td></tr></table>`;
}

/* ── Branded header ── */
function buildBrandingHeader(branding: any): string {
  if (!branding?.is_active) return '';
  const color = branding.primary_color || '#0A66C2';
  const bg = branding.secondary_color || '#F8FAFC';
  const font = branding.font_family || 'Inter';
  const style = branding.header_style || 'logo_name';

  let inner = '';
  if (style === 'logo_only' && branding.logo_url) {
    inner = `<img src="${branding.logo_url}" alt="${branding.company_name || ''}" style="max-height:44px" />`;
  } else if (style === 'name_only') {
    inner = `<span style="font-size:20px;font-weight:700;color:${color};letter-spacing:-0.3px">${branding.company_name || ''}</span>`;
  } else {
    inner = `${branding.logo_url ? `<img src="${branding.logo_url}" alt="" style="max-height:36px;margin-right:12px;vertical-align:middle" />` : ''}<span style="font-size:20px;font-weight:700;color:${color};vertical-align:middle;letter-spacing:-0.3px">${branding.company_name || ''}</span>`;
  }

  return `<div style="font-family:${font},Arial,sans-serif;background:${bg};padding:20px 28px;text-align:center;border-radius:8px 8px 0 0">${inner}</div>`;
}

/* ── Branded footer ── */
function buildBrandingFooter(branding: any, companyName: string): string {
  if (!branding?.is_active) {
    return `<div style="font-size:11px;color:#aaa;text-align:center;padding:16px 24px;border-top:1px solid #f0f0f0;margin-top:28px">${companyName}</div>`;
  }
  const font = branding.font_family || 'Inter';
  const text = branding.footer_text || '';
  return `<div style="font-family:${font},Arial,sans-serif;font-size:11px;color:#999;text-align:center;padding:18px 24px;border-top:1px solid #f0f0f0;margin-top:28px">${branding.company_name || companyName}${text ? ` · ${text}` : ''}</div>`;
}

/* ── Wrap email in premium layout ── */
function wrapPremiumEmail(bodyHtml: string, headerHtml: string, signatureHtml: string, footerHtml: string, branding: any): string {
  const font = branding?.font_family || 'Inter';
  const maxWidth = branding?.email_width ? `${branding.email_width}px` : '640px';

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f5f7;-webkit-font-smoothing:antialiased">
<div style="width:100%;background-color:#f4f5f7;padding:32px 16px">
  <div style="max-width:${maxWidth};margin:0 auto;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08),0 4px 12px rgba(0,0,0,0.04)">
    ${headerHtml}
    <div style="padding:28px 32px;font-family:${font},Arial,sans-serif;font-size:15px;line-height:1.7;color:#1a1a2e">
      ${bodyHtml}
      ${signatureHtml}
    </div>
    ${footerHtml}
  </div>
</div>
</body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authError } = await userClient.auth.getUser();
    if (authError || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { prospect_id } = await req.json();
    if (!prospect_id) {
      return new Response(JSON.stringify({ error: 'prospect_id is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get prospect data
    const { data: prospect, error: prospectErr } = await supabase
      .from('prospects')
      .select('*')
      .eq('id', prospect_id)
      .single();

    if (prospectErr || !prospect) {
      console.error('Prospect fetch error:', prospectErr?.message);
      return new Response(JSON.stringify({ error: 'Prospect not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const tenantId = prospect.tenant_id;

    // Get automation settings
    const { data: settings, error: settingsErr } = await supabase
      .from('prospect_automation_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .single();

    if (settingsErr || !settings || !settings.is_enabled) {
      console.log('Automation disabled or no settings found for tenant:', tenantId);
      return new Response(JSON.stringify({ message: 'Automation disabled', skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const results: Record<string, any> = { auto_assigned: false, email_sent: false };

    // ── Auto-assign prospect ──
    if (settings.auto_assign_enabled && settings.default_assignee_id && !prospect.assigned_sales_executive_id) {
      try {
        const { error: assignErr } = await supabase
          .from('prospects')
          .update({ assigned_sales_executive_id: settings.default_assignee_id })
          .eq('id', prospect_id);

        if (!assignErr) {
          results.auto_assigned = true;
          results.assigned_to = settings.default_assignee_id;
          console.log('Auto-assigned prospect', prospect_id, 'to', settings.default_assignee_id);
        } else {
          console.error('Auto-assign failed:', assignErr.message);
          results.assign_error = assignErr.message;
        }
      } catch (assignCatch) {
        console.error('Auto-assign exception:', assignCatch);
        results.assign_error = assignCatch instanceof Error ? assignCatch.message : 'Unknown assign error';
      }
    }

    // ── Send introduction email ──
    if (settings.auto_email_enabled && prospect.email && !prospect.intro_email_sent) {
      try {
        // Fetch company name, branding, and signature in parallel
        const [orgResult, brandingResult, signatureResult, senderResult] = await Promise.all([
          supabase.from('organization_settings').select('setting_value').eq('setting_key', 'company_name').eq('tenant_id', tenantId).single(),
          supabase.from('email_branding').select('*').eq('tenant_id', tenantId).limit(1).maybeSingle(),
          supabase.from('email_signatures').select('*').eq('user_id', userData.user.id).eq('is_default', true).limit(1).maybeSingle(),
          supabase.from('profiles').select('full_name, email, employee_title, mobile').eq('id', userData.user.id).single(),
        ]);

        const companyName = orgResult.data?.setting_value || 'Our Company';
        const branding = brandingResult.data || null;
        const signature = signatureResult.data || null;
        const senderProfile = senderResult.data || null;

        // If no default signature found, try any signature for this user
        let sigForEmail = signature;
        if (!sigForEmail) {
          const { data: anySig } = await supabase
            .from('email_signatures')
            .select('*')
            .eq('user_id', userData.user.id)
            .eq('is_active', true)
            .limit(1)
            .maybeSingle();
          sigForEmail = anySig;
        }

        // Resolve template
        const savedSubject = settings.email_subject || '';
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedSubject);

        let subject = 'Introduction – ' + companyName;
        let body = '';

        if (isUuid) {
          const { data: template } = await supabase
            .from('message_templates')
            .select('email_subject, email_body, message_content')
            .eq('id', savedSubject)
            .single();

          if (template) {
            subject = template.email_subject || subject;
            body = template.email_body || template.message_content || '';
            console.log('Resolved template:', savedSubject);
          } else {
            console.warn('Template not found for ID:', savedSubject);
          }
        } else {
          subject = savedSubject || subject;
          body = settings.email_body || '';
        }

        // Build template variables
        const senderName = senderProfile?.full_name || companyName;
        const senderEmail = senderProfile?.email || userData.user.email || '';
        const templateVars: Record<string, string> = {
          '{{name}}': prospect.contact_person || prospect.business_name || 'there',
          '{{contact_name}}': prospect.contact_person || prospect.business_name || 'Sir/Madam',
          '{{company}}': prospect.business_name || '',
          '{{company_name}}': companyName,
          '{{service_type}}': prospect.service_category || '',
          '{{sender_name}}': senderName,
          '{{user_name}}': senderName,
          '{{user_email}}': senderEmail,
          '{{designation}}': sigForEmail?.designation || senderProfile?.employee_title || 'Sales Executive',
          '{{phone}}': sigForEmail?.phone || senderProfile?.mobile || '',
          '{{email}}': prospect.email || '',
          '{{website}}': sigForEmail?.website || '',
          '{{company_email}}': senderEmail,
          '{{company_phone}}': sigForEmail?.phone || '',
        };

        // Replace all variables
        for (const [key, value] of Object.entries(templateVars)) {
          const escapedKey = key.replace(/[{}]/g, '\\$&');
          subject = subject.replace(new RegExp(escapedKey, 'g'), value);
          body = body.replace(new RegExp(escapedKey, 'g'), value);
        }

        // Build body HTML (handle plain text)
        const isHtml = /<[a-z][\s\S]*>/i.test(body);
        let bodyContent: string;
        if (isHtml) {
          bodyContent = body;
        } else {
          bodyContent = body.split('\n').map((line: string) => line.trim() ? `<p style="margin:0 0 12px">${line}</p>` : '<br/>').join('');
        }

        // Build premium branded email
        const headerHtml = buildBrandingHeader(branding);

        // Build signature
        let signatureHtml = '';
        if (sigForEmail) {
          // Inject branding logo into signature if sig has no logo
          const sigWithLogo = { ...sigForEmail };
          if (!sigWithLogo.logo_url && branding?.logo_url) {
            sigWithLogo.logo_url = branding.logo_url;
          }
          signatureHtml = buildSignatureHtml(sigWithLogo, branding);
        } else {
          // Fallback signature from profile data
          const lines: string[] = [];
          lines.push(`<strong>${senderName}</strong>`);
          if (senderProfile?.employee_title) lines.push(senderProfile.employee_title);
          lines.push(companyName);
          if (senderProfile?.mobile) lines.push(`📞 ${senderProfile.mobile}`);
          if (senderEmail) lines.push(`✉ ${senderEmail}`);
          signatureHtml = `<div style="margin-top:24px;border-top:2px solid ${branding?.primary_color || '#0A66C2'};padding-top:14px;font-size:13px;color:#555;line-height:1.5">Best Regards,<br/>${lines.join('<br/>')}</div>`;
        }

        const footerHtml = buildBrandingFooter(branding, companyName);
        const htmlBody = wrapPremiumEmail(bodyContent, headerHtml, signatureHtml, footerHtml, branding);

        // Parse CC and BCC
        const ccList = (settings.default_cc || '')
          .split(',').map((e: string) => e.trim()).filter((e: string) => e && e.includes('@'));
        const bccList = (settings.default_bcc || '')
          .split(',').map((e: string) => e.trim()).filter((e: string) => e && e.includes('@'));

        console.log('Sending premium email to:', prospect.email, 'CC:', ccList, 'BCC:', bccList);

        const emailPayload: Record<string, any> = {
          to: prospect.email,
          subject,
          html: htmlBody,
          prospect_id: prospect_id,
          email_type: 'prospect_introduction',
          module_source: 'prospect_automation',
          sender_name: senderName,
        };

        if (ccList.length > 0) emailPayload.cc = ccList;
        if (bccList.length > 0) emailPayload.bcc = bccList;

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify(emailPayload),
        });

        const emailResponseText = await emailResponse.text();

        if (emailResponse.ok) {
          try {
            await supabase
              .from('prospects')
              .update({
                intro_email_sent: true,
                intro_email_sent_at: new Date().toISOString(),
              })
              .eq('id', prospect_id);
          } catch (updateErr) {
            console.error('Failed to update intro_email_sent flag:', updateErr);
          }

          results.email_sent = true;
          results.cc_count = ccList.length;
          results.bcc_count = bccList.length;
          console.log('Premium email sent successfully to', prospect.email);
        } else {
          console.error('Email send failed:', emailResponse.status, emailResponseText);
          results.email_error = `Failed to send email: ${emailResponse.status}`;
        }
      } catch (emailErr) {
        console.error('Email automation error:', emailErr);
        results.email_error = emailErr instanceof Error ? emailErr.message : 'Email failed';
      }
    }

    // Log activity
    try {
      await supabase.from('activity_logs').insert({
        action_type: 'prospect_automation_triggered',
        entity_type: 'prospect',
        entity_id: prospect_id,
        performed_by: userData.user.id,
        tenant_id: tenantId,
        new_data: results,
      });
    } catch (logErr) {
      console.error('Activity log failed (non-blocking):', logErr);
    }

    return new Response(JSON.stringify({ success: true, ...results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Prospect automation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Automation failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
