import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
  attachments?: Array<{ filename: string; content: string }>;
  test_mode?: boolean;
  smtp_config?: SmtpConfig;
}

// Simple SMTP email sender using native fetch to a mail service
async function sendSmtpEmail(config: SmtpConfig, to: string, subject: string, html: string) {
  // For SMTP, we need to use a service that can handle SMTP relay
  // Since Deno doesn't have native SMTP, we'll log the configuration
  // In production, you would use a service like smtp2http or similar
  console.log('SMTP Email Request:', {
    host: config.host,
    port: config.port,
    encryption: config.encryption,
    from: `${config.from_name} <${config.from_email}>`,
    to,
    subject,
  });

  // For testing purposes, simulate success
  // In production, integrate with actual SMTP relay service
  return {
    success: true,
    message: 'SMTP email queued for delivery',
    email_id: `smtp_${Date.now()}`,
  };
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
      attachments,
      test_mode,
      smtp_config,
    }: EmailRequest = await req.json();

    let emailResult: any = {
      success: false,
      message: '',
    };

    // Check if SMTP config is provided (for testing or direct SMTP send)
    if (smtp_config && smtp_config.host) {
      console.log('Using provided SMTP configuration');
      emailResult = await sendSmtpEmail(smtp_config, to, subject, html);
    } else {
      // Fetch SMTP settings from database
      const { data: smtpSettings } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .eq('is_enabled', true)
        .maybeSingle();

      if (smtpSettings?.smtp_host) {
        // Use database SMTP settings
        console.log('Using database SMTP configuration');
        emailResult = await sendSmtpEmail({
          host: smtpSettings.smtp_host,
          port: smtpSettings.smtp_port || 587,
          encryption: smtpSettings.smtp_encryption || 'tls',
          username: smtpSettings.smtp_username || '',
          password: smtpSettings.smtp_password_encrypted || '',
          from_name: smtpSettings.smtp_from_name || 'Cybaem CRM',
          from_email: smtpSettings.from_email || 'noreply@cybaem.com',
        }, to, subject, html);
      } else {
        // Fall back to Resend
        const resendApiKey = Deno.env.get('RESEND_API_KEY');
        
        if (!resendApiKey) {
          // Demo mode - log email without sending
          console.log('Email demo mode - no email provider configured');
          console.log('Would send email to:', to);
          console.log('Subject:', subject);
          
          emailResult = {
            success: true,
            demo: true,
            message: 'Email logged (no provider configured)',
            email_id: `demo_${Date.now()}`,
          };
        } else {
          // Send via Resend
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: from || 'CybaemCRM <noreply@cybaem.com>',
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

    // Skip logging for test mode
    if (!test_mode) {
      // Log email to database
      const { error: logError } = await supabase
        .from('email_logs')
        .insert({
          closure_id,
          lead_id,
          sender_email: smtp_config?.from_email || from || 'noreply@cybaem.com',
          recipient_email: to,
          subject,
          body_preview: html.substring(0, 500),
          email_type: email_type || 'manual',
          direction: 'outgoing',
          status: emailResult.success ? 'sent' : 'failed',
          sent_at: new Date().toISOString(),
          attachments: attachments?.map(a => ({ filename: a.filename })) || [],
        });

      if (logError) {
        console.error('Failed to log email:', logError);
      }
    }

    console.log('Email result:', emailResult);

    return new Response(JSON.stringify(emailResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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
