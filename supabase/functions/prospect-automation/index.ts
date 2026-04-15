import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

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
        // Get company name from org settings
        const { data: orgSetting } = await supabase
          .from('organization_settings')
          .select('setting_value')
          .eq('setting_key', 'company_name')
          .eq('tenant_id', tenantId)
          .single();

        const companyName = orgSetting?.setting_value || 'Our Company';

        // Get user profile for sender info
        const { data: senderProfile } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', userData.user.id)
          .single();

        // Resolve template: email_subject may be a UUID (template ref) or actual subject text
        const savedSubject = settings.email_subject || '';
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedSubject);

        let subject = 'Introduction – ' + companyName;
        let body = '';

        if (isUuid) {
          // Template ID mode - fetch from message_templates
          const { data: template } = await supabase
            .from('message_templates')
            .select('email_subject, email_body, message_content')
            .eq('id', savedSubject)
            .single();

          if (template) {
            subject = template.email_subject || subject;
            body = template.email_body || template.message_content || '';
            console.log('Resolved template:', savedSubject, 'Subject:', subject);
          } else {
            console.warn('Template not found for ID:', savedSubject, '- using defaults');
          }
        } else {
          // Custom mode - use stored subject/body directly
          subject = savedSubject || subject;
          body = settings.email_body || '';
        }

        // Build template variables
        const templateVars: Record<string, string> = {
          '{{name}}': prospect.contact_person || prospect.business_name || 'there',
          '{{contact_name}}': prospect.contact_person || prospect.business_name || 'Sir/Madam',
          '{{company}}': prospect.business_name || '',
          '{{company_name}}': companyName,
          '{{service_type}}': prospect.service_category || '',
          '{{sender_name}}': senderProfile?.full_name || companyName,
          '{{user_name}}': senderProfile?.full_name || companyName,
          '{{user_email}}': senderProfile?.email || userData.user.email || '',
          '{{designation}}': 'Sales Executive',
          '{{email}}': prospect.email || '',
        };

        // Replace all template variables
        for (const [key, value] of Object.entries(templateVars)) {
          const escapedKey = key.replace(/[{}]/g, '\\$&');
          subject = subject.replace(new RegExp(escapedKey, 'g'), value);
          body = body.replace(new RegExp(escapedKey, 'g'), value);
        }

        // Detect if body is already HTML or plain text
        const isHtml = /<[a-z][\s\S]*>/i.test(body);
        let htmlBody: string;

        if (isHtml) {
          htmlBody = `
            <div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333;">
              ${body}
            </div>
          `;
        } else {
          htmlBody = `
            <div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333;">
              ${body.split('\n').map((line: string) => line.trim() ? `<p style="margin: 0 0 10px;">${line}</p>` : '<br/>').join('')}
            </div>
          `;
        }

        // Parse CC and BCC from settings
        const ccList = (settings.default_cc || '')
          .split(',')
          .map((e: string) => e.trim())
          .filter((e: string) => e && e.includes('@'));
        const bccList = (settings.default_bcc || '')
          .split(',')
          .map((e: string) => e.trim())
          .filter((e: string) => e && e.includes('@'));

        console.log('Sending email to:', prospect.email, 'CC:', ccList, 'BCC:', bccList, 'Subject:', subject);

        // Build email payload
        const emailPayload: Record<string, any> = {
          to: prospect.email,
          subject,
          html: htmlBody,
          prospect_id: prospect_id,
          email_type: 'prospect_introduction',
          module_source: 'prospect_automation',
          sender_name: senderProfile?.full_name || companyName,
        };

        if (ccList.length > 0) {
          emailPayload.cc = ccList;
        }
        if (bccList.length > 0) {
          emailPayload.bcc = bccList;
        }

        // Call the existing send-email edge function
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
          // Mark email as sent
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
          console.log('Email sent successfully to', prospect.email);
        } else {
          console.error('Email send failed:', emailResponse.status, emailResponseText);
          results.email_error = `Failed to send email: ${emailResponse.status}`;
        }
      } catch (emailErr) {
        console.error('Email automation error:', emailErr);
        results.email_error = emailErr instanceof Error ? emailErr.message : 'Email failed';
      }
    }

    // Log activity (non-blocking)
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