import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

/* ── Signature HTML generator ── */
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

  // Social links support
  let socialHtml = '';
  if (sig.social_links) {
    try {
      const links = typeof sig.social_links === 'string' ? JSON.parse(sig.social_links) : sig.social_links;
      const socialItems: string[] = [];
      if (links.linkedin) socialItems.push(`<a href="${links.linkedin}" style="color:${color};text-decoration:none;font-size:12px">LinkedIn</a>`);
      if (links.twitter) socialItems.push(`<a href="${links.twitter}" style="color:${color};text-decoration:none;font-size:12px">Twitter</a>`);
      if (links.facebook) socialItems.push(`<a href="${links.facebook}" style="color:${color};text-decoration:none;font-size:12px">Facebook</a>`);
      if (links.instagram) socialItems.push(`<a href="${links.instagram}" style="color:${color};text-decoration:none;font-size:12px">Instagram</a>`);
      if (socialItems.length > 0) socialHtml = `<div style="margin-top:6px">${socialItems.join(' · ')}</div>`;
    } catch (_) { /* ignore */ }
  }

  if (layout === 'compact') {
    return `<div style="font-family:${font},Arial,sans-serif;font-size:12px;color:#555;margin-top:20px;border-top:1px solid #e5e7eb;padding-top:10px"><strong style="color:${color}">${name}</strong>${designation ? ` · ${designation}` : ''}${phone ? ` · 📞 ${phone}` : ''}${email ? ` · ${email}` : ''}${website ? ` · ${website}` : ''}${socialHtml}</div>`;
  }

  if (layout === 'classic') {
    const lines: string[] = [];
    lines.push('Best Regards,');
    if (name) lines.push(`<strong>${name}</strong>`);
    if (designation) lines.push(designation);
    if (phone) lines.push(`📞 ${phone}`);
    if (email) lines.push(`✉ ${email}`);
    if (website) lines.push(`🌐 ${website}`);
    return `<div style="font-family:${font},Arial,sans-serif;font-size:13px;color:#555;margin-top:24px">${lines.join('<br/>')}${socialHtml}</div>`;
  }

  return `<table style="font-family:${font},Arial,sans-serif;font-size:13px;color:#555;margin-top:28px;border-top:2px solid ${color};padding-top:14px" cellpadding="0" cellspacing="0"><tr>${logoUrl ? `<td style="padding-right:14px;vertical-align:top"><img src="${logoUrl}" alt="" style="width:52px;height:52px;border-radius:10px;object-fit:contain" /></td>` : ''}<td style="vertical-align:top"><div style="font-weight:700;font-size:15px;color:${color}">${name}</div>${designation ? `<div style="font-size:12px;color:#888;margin-top:3px">${designation}</div>` : ''}${phone ? `<div style="font-size:12px;margin-top:5px">📞 ${phone}</div>` : ''}${email ? `<div style="font-size:12px">✉ ${email}</div>` : ''}${website ? `<div style="font-size:12px">🌐 ${website}</div>` : ''}${socialHtml}</td></tr></table>`;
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

/* ── Premium email wrapper ── */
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

/* ── AI notes-based email generator ── */
async function generateNotesBasedEmail(args: {
  notes: string;
  description: string;
  prospect: any;
  companyName: string;
  senderName: string;
  promptOverride?: string;
}): Promise<{ subject: string; bodyHtml: string; summary: string; industry: string; serviceSuggestion: string } | null> {
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) {
    console.warn('LOVABLE_API_KEY missing — skipping AI generation');
    return null;
  }

  const contactName = args.prospect.contact_person || args.prospect.business_name || 'there';
  const businessName = args.prospect.business_name || '';
  const serviceCategory = args.prospect.service_category || '';

  const defaultInstructions = `You are a professional B2B sales email writer for ${args.companyName}.
Analyze the prospect's notes and description to identify their industry, requirements, pain points and interested services.
Write a personalized, professional introduction email (HTML, ~120-180 words) with:
- Warm greeting using contact name
- One sentence acknowledging their context (extracted from notes — never quote raw notes)
- A relevant solution pitch tailored to their industry/needs
- A concise, confident CTA inviting a quick conversation (avoid slow-sounding phrases like "Would you be open to a brief call next week to explore how we can contribute to your growth?"). Instead use direct, professional language like "Are you available for a quick 10-minute call this week?" or "Can we schedule a brief call to discuss your needs?"
- Polished grammar, no marketing fluff, no emojis
Do NOT include a signature, salutation block, or unsubscribe — those are appended automatically.`;

  const userPrompt = `Prospect:
- Contact: ${contactName}
- Company: ${businessName}
- Service category: ${serviceCategory || 'unknown'}

Notes:
${args.notes || '(none)'}

Description:
${args.description || '(none)'}

Generate the email now.`;

  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: args.promptOverride?.trim() || defaultInstructions },
          { role: 'user', content: userPrompt },
        ],
        tools: [{
          type: 'function',
          function: {
            name: 'compose_email',
            description: 'Return personalized email content',
            parameters: {
              type: 'object',
              properties: {
                subject: { type: 'string', description: 'Email subject line, max 80 chars' },
                body_html: { type: 'string', description: 'Email body in clean HTML using <p> tags. No signature.' },
                notes_summary: { type: 'string', description: 'One-sentence summary of what the prospect needs' },
                industry: { type: 'string', description: 'Detected industry e.g. Real Estate, SaaS, Manufacturing' },
                service_suggestion: { type: 'string', description: 'Primary service we should pitch' },
              },
              required: ['subject', 'body_html', 'notes_summary', 'industry', 'service_suggestion'],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: 'function', function: { name: 'compose_email' } },
      }),
    });

    if (!response.ok) {
      console.error('AI gateway error', response.status, await response.text());
      return null;
    }

    const data = await response.json();
    const args0 = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args0) return null;
    const parsed = JSON.parse(args0);
    return {
      subject: parsed.subject || '',
      bodyHtml: parsed.body_html || '',
      summary: parsed.notes_summary || '',
      industry: parsed.industry || '',
      serviceSuggestion: parsed.service_suggestion || '',
    };
  } catch (err) {
    console.error('AI generation failed:', err);
    return null;
  }
}

/* ── Industry content mapper ── */
function mapServiceCategoryToIndustryKey(serviceCategory: string | null): string {
  if (!serviceCategory) return '';
  const mapping: Record<string, string> = {
    hardware: 'it_services',
    network: 'it_services',
    software: 'it_services',
    cloud: 'it_services',
    itsm: 'it_services',
    website_development: 'it_services',
    digital_marketing: 'retail',
    erp_crm: 'manufacturing',
    infrastructure_setup: 'it_services',
  };
  return mapping[serviceCategory] || serviceCategory;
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

    // Get prospect
    const { data: prospect, error: prospectErr } = await supabase
      .from('prospects')
      .select('*')
      .eq('id', prospect_id)
      .single();

    if (prospectErr || !prospect) {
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
      return new Response(JSON.stringify({ message: 'Automation disabled', skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const results: Record<string, any> = { auto_assigned: false, email_sent: false };

    // ── Auto-assign prospect ──
    if (settings.auto_assign_enabled && settings.default_assignee_id && !prospect.assigned_to) {
      try {
        const { error: assignErr } = await supabase
          .from('prospects')
          .update({ assigned_to: settings.default_assignee_id })
          .eq('id', prospect_id);
        if (!assignErr) {
          results.auto_assigned = true;
          results.assigned_to = settings.default_assignee_id;
        } else {
          results.assign_error = assignErr.message;
        }
      } catch (e) {
        results.assign_error = e instanceof Error ? e.message : 'Unknown assign error';
      }
    }

    // ── Send introduction email ──
    if (settings.auto_email_enabled && prospect.email && !prospect.intro_email_sent) {
      try {
        // Parallel fetches: org, branding, signature, sender profile, industry content
        const sigUserId = settings.default_assignee_id || userData.user.id;
        const specificSigId = settings.default_signature_id;

        const fetchPromises: Promise<any>[] = [
          supabase.from('organization_settings').select('setting_value').eq('setting_key', 'company_name').eq('tenant_id', tenantId).single(),
          supabase.from('email_branding').select('*').eq('tenant_id', tenantId).limit(1).maybeSingle(),
          supabase.from('profiles').select('full_name, email, employee_title, mobile').eq('id', sigUserId).single(),
        ];

        // Fetch specific signature or default
        if (specificSigId && specificSigId !== 'auto') {
          fetchPromises.push(
            supabase.from('email_signatures').select('*').eq('id', specificSigId).single()
          );
        } else {
          fetchPromises.push(
            supabase.from('email_signatures').select('*').eq('user_id', sigUserId).eq('is_default', true).limit(1).maybeSingle()
          );
        }

        // Fetch industry content if enabled
        const industryEnabled = settings.industry_personalization_enabled ?? false;
        if (industryEnabled && prospect.service_category) {
          const industryKey = mapServiceCategoryToIndustryKey(prospect.service_category);
          fetchPromises.push(
            supabase.from('industry_content_templates').select('*').eq('tenant_id', tenantId).eq('industry_key', industryKey).eq('is_active', true).limit(1).maybeSingle()
          );
        }

        const [orgResult, brandingResult, senderResult, sigResult, industryResult] = await Promise.all(fetchPromises);

        const companyName = orgResult.data?.setting_value || 'Cybaem Tech Private Limited';
        const branding = brandingResult.data || null;
        const senderProfile = senderResult.data || null;
        let sigForEmail = sigResult?.data || null;

        // Fallback to any active signature
        if (!sigForEmail) {
          const { data: anySig } = await supabase
            .from('email_signatures')
            .select('*')
            .eq('user_id', sigUserId)
            .eq('is_active', true)
            .limit(1)
            .maybeSingle();
          sigForEmail = anySig;
        }

        // Industry content
        const industryContent = industryResult?.data || null;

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
          // Industry variables
          '{{industry_intro}}': industryContent?.intro_text || '',
          '{{industry_services}}': industryContent?.services_text || '',
          '{{industry_cta}}': industryContent?.cta_text || '',
          '{{industry}}': prospect.service_category || '',
        };

        // Build signature HTML for {{signature}} variable
        let signatureHtmlForVar = '';
        if (sigForEmail) {
          const sigWithLogo = { ...sigForEmail };
          if (!sigWithLogo.logo_url && branding?.logo_url) sigWithLogo.logo_url = branding.logo_url;
          signatureHtmlForVar = buildSignatureHtml(sigWithLogo, branding);
        } else {
          const lines: string[] = [];
          lines.push(`<strong>${senderName}</strong>`);
          if (senderProfile?.employee_title) lines.push(senderProfile.employee_title);
          lines.push(companyName);
          if (senderProfile?.mobile) lines.push(`📞 ${senderProfile.mobile}`);
          if (senderEmail) lines.push(`✉ ${senderEmail}`);
          signatureHtmlForVar = `<div style="margin-top:24px;border-top:2px solid ${branding?.primary_color || '#0A66C2'};padding-top:14px;font-size:13px;color:#555;line-height:1.5">Best Regards,<br/>${lines.join('<br/>')}</div>`;
        }
        templateVars['{{signature}}'] = signatureHtmlForVar;

        // ── Notes-based AI generation (overrides subject/body when notes present) ──
        const notesAiEnabled = (settings as any).notes_ai_email_enabled === true;
        const promptOverride = (settings as any).notes_ai_prompt_override || '';
        const notesText = (prospect.notes || '').toString().trim();
        const descriptionText = (prospect.description || '').toString().trim();
        const hasContext = (notesText.length + descriptionText.length) >= 10;

        let aiUsed = false;
        let aiMeta: { summary: string; industry: string; serviceSuggestion: string } | null = null;

        if (notesAiEnabled && hasContext) {
          const aiResult = await generateNotesBasedEmail({
            notes: notesText,
            description: descriptionText,
            prospect,
            companyName,
            senderName,
            promptOverride,
          });
          if (aiResult && aiResult.bodyHtml) {
            subject = aiResult.subject || subject;
            body = aiResult.bodyHtml;
            aiUsed = true;
            aiMeta = {
              summary: aiResult.summary,
              industry: aiResult.industry,
              serviceSuggestion: aiResult.serviceSuggestion,
            };
            // Expose extra variables for templates that may reference them
            templateVars['{{notes_summary}}'] = aiResult.summary;
            templateVars['{{industry}}'] = aiResult.industry || templateVars['{{industry}}'];
            templateVars['{{service_suggestion}}'] = aiResult.serviceSuggestion;
          }
        }
        if (!templateVars['{{notes_summary}}']) templateVars['{{notes_summary}}'] = '';
        if (!templateVars['{{service_suggestion}}']) templateVars['{{service_suggestion}}'] = '';

        // Replace all variables
        for (const [key, value] of Object.entries(templateVars)) {
          const escapedKey = key.replace(/[{}]/g, '\\$&');
          subject = subject.replace(new RegExp(escapedKey, 'g'), value);
          body = body.replace(new RegExp(escapedKey, 'g'), value);
        }

        // Check if body already contains signature via {{signature}} variable
        const hasInlineSignature = body.includes(signatureHtmlForVar) || body.includes('Regards,');

        // Build body HTML
        const isHtml = /<[a-z][\s\S]*>/i.test(body);
        let bodyContent: string;
        if (isHtml) {
          bodyContent = body;
        } else {
          bodyContent = body.split('\n').map((line: string) => line.trim() ? `<p style="margin:0 0 12px">${line}</p>` : '<br/>').join('');
        }

        // Build premium email
        const headerHtml = buildBrandingHeader(branding);

        // Only add signature if not already in body
        let signatureHtml = '';
        if (!hasInlineSignature) {
          if (sigForEmail) {
            const sigWithLogo = { ...sigForEmail };
            if (!sigWithLogo.logo_url && branding?.logo_url) sigWithLogo.logo_url = branding.logo_url;
            signatureHtml = buildSignatureHtml(sigWithLogo, branding);
          } else {
            const lines: string[] = [];
            lines.push(`<strong>${senderName}</strong>`);
            if (senderProfile?.employee_title) lines.push(senderProfile.employee_title);
            lines.push(companyName);
            if (senderProfile?.mobile) lines.push(`📞 ${senderProfile.mobile}`);
            if (senderEmail) lines.push(`✉ ${senderEmail}`);
            signatureHtml = `<div style="margin-top:24px;border-top:2px solid ${branding?.primary_color || '#0A66C2'};padding-top:14px;font-size:13px;color:#555;line-height:1.5">Best Regards,<br/>${lines.join('<br/>')}</div>`;
          }
        }

        const footerHtml = buildBrandingFooter(branding, companyName);
        const htmlBody = wrapPremiumEmail(bodyContent, headerHtml, signatureHtml, footerHtml, branding);

        // Parse CC/BCC
        const ccList = (settings.default_cc || '')
          .split(',').map((e: string) => e.trim()).filter((e: string) => e && e.includes('@'));
        const bccList = (settings.default_bcc || '')
          .split(',').map((e: string) => e.trim()).filter((e: string) => e && e.includes('@'));

        console.log('Sending email to:', prospect.email, 'Industry:', prospect.service_category, 'Personalized:', !!industryContent);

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
          results.industry_personalized = !!industryContent;
          results.ai_notes_used = aiUsed;
          if (aiMeta) results.ai_meta = aiMeta;
        } else {
          console.error('Email send failed:', emailResponse.status, emailResponseText);
          results.email_error = `Failed: ${emailResponse.status}`;
        }
      } catch (emailErr) {
        console.error('Email automation error:', emailErr);
        results.email_error = emailErr instanceof Error ? emailErr.message : 'Email failed';
      }
    }

    // Activity log
    try {
      await supabase.from('activity_logs').insert({
        action_type: 'prospect_automation_triggered',
        entity_type: 'prospect',
        entity_id: prospect_id,
        performed_by: userData.user.id,
        tenant_id: tenantId,
        new_data: results,
      });
    } catch (_) { /* non-blocking */ }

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
