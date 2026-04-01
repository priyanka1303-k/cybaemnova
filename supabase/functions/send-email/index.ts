import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SmtpConfig {
  host: string;
  port: number;
  encryption: string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

interface EmailRequest {
  to: string;
  subject: string;
  html: string;
  from?: string;
  closure_id?: string;
  lead_id?: string;
  email_type?: string;
  notification_type?: string;
  module_source?: string;
  attachments?: Array<{ filename: string; content: string }>;
  test_mode?: boolean;
  smtp_config?: SmtpConfig;
}

async function sendSmtpEmail(
  config: SmtpConfig,
  to: string,
  subject: string,
  html: string,
  _attachments?: Array<{ filename: string; content: string }>
) {
  console.log('SMTP Email Request:', {
    host: config.host,
    port: config.port,
    encryption: config.encryption,
    from: `${config.from_name} <${config.from_email}>`,
    to,
    subject,
  });

  // Determine TLS settings based on encryption type
  const useTLS = config.encryption === 'tls' || config.encryption === 'starttls';
  const useSSL = config.encryption === 'ssl';

  const client = new SMTPClient({
    connection: {
      hostname: config.host,
      port: config.port,
      tls: useSSL,
      auth: config.username ? {
        username: config.username,
        password: config.password,
      } : undefined,
    },
  });

  try {
    await client.send({
      from: config.from_name
        ? `${config.from_name} <${config.from_email}>`
        : config.from_email,
      to: to,
      subject: subject,
      content: 'auto',
      html: html,
    });

    await client.close();

    return {
      success: true,
      message: 'Email sent successfully via SMTP',
      email_id: `smtp_${Date.now()}`,
    };
  } catch (smtpError) {
    console.error('SMTP send failed:', smtpError);
    try { await client.close(); } catch (_) { /* ignore */ }

    return {
      success: false,
      message: `SMTP error: ${smtpError instanceof Error ? smtpError.message : 'Unknown error'}`,
      email_id: null,
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const {
      to,
      subject,
      html,
      from,
      closure_id,
      lead_id,
      email_type,
      notification_type,
      module_source,
      attachments,
      test_mode,
      smtp_config,
    }: EmailRequest = await req.json();

    if (!to || !subject || !html) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: to, subject, html' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let emailResult: { success: boolean; message: string; email_id?: string | null; demo?: boolean } = {
      success: false,
      message: '',
    };

    // 1. Use provided SMTP config (for testing or direct SMTP send)
    if (smtp_config && smtp_config.host) {
      console.log('Using provided SMTP configuration');
      emailResult = await sendSmtpEmail(smtp_config, to, subject, html, attachments);
    } else {
      // 2. Fetch SMTP settings from database
      const { data: smtpSettings } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .eq('is_enabled', true)
        .maybeSingle();

      if (smtpSettings?.smtp_host) {
        console.log('Using database SMTP configuration');
        emailResult = await sendSmtpEmail({
          host: smtpSettings.smtp_host,
          port: smtpSettings.smtp_port || 587,
          encryption: smtpSettings.smtp_encryption || 'tls',
          username: smtpSettings.smtp_username || '',
          password: smtpSettings.smtp_password_encrypted || '',
          from_name: smtpSettings.smtp_from_name || 'CRM System',
          from_email: smtpSettings.from_email || 'noreply@crm.com',
        }, to, subject, html, attachments);
      } else {
        // 3. Fall back to Resend
        const resendApiKey = Deno.env.get('RESEND_API_KEY');

        if (!resendApiKey) {
          console.log('Email demo mode - no email provider configured');
          emailResult = {
            success: true,
            demo: true,
            message: 'Email logged (no provider configured). Configure SMTP in Settings → Integrations → Email.',
            email_id: `demo_${Date.now()}`,
          };
        } else {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: from || 'CRM <noreply@crm.com>',
              to: [to],
              subject,
              html,
              attachments,
            }),
          });

          if (response.ok) {
            const result = await response.json();
            emailResult = {
              success: true,
              message: 'Email sent successfully via Resend',
              email_id: result.id,
            };
          } else {
            const error = await response.text();
            throw new Error(`Resend error: ${error}`);
          }
        }
      }
    }

    // Log email to database
    const { error: logError } = await supabase
      .from('email_logs')
      .insert({
        closure_id,
        lead_id,
        sender_email: smtp_config?.from_email || from || 'noreply@crm.com',
        recipient_email: to,
        subject,
        body_preview: html.substring(0, 500),
        email_type: test_mode ? 'smtp_test' : (email_type || notification_type || 'manual'),
        direction: 'outgoing',
        status: emailResult.success ? 'sent' : 'failed',
        sent_at: new Date().toISOString(),
        attachments: attachments?.map(a => ({ filename: a.filename })) || [],
      });

    if (logError) {
      console.error('Failed to log email:', logError);
    }

    console.log('Email result:', emailResult);

    return new Response(JSON.stringify(emailResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: emailResult.success ? 200 : 500,
    });
  } catch (error: unknown) {
    console.error('Email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
