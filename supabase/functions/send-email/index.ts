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
  notification_type?: string;
  module_source?: string;
  attachments?: Array<{ filename: string; content: string }>;
  test_mode?: boolean;
  smtp_config?: SmtpConfig;
}

// Build SMTP connection URL for Deno's native smtp
function buildSmtpUrl(config: SmtpConfig): string {
  const protocol = config.encryption === 'ssl' ? 'smtps' : 'smtp';
  const auth = config.username 
    ? `${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@` 
    : '';
  return `${protocol}://${auth}${config.host}:${config.port}`;
}

// Send email via SMTP using fetch to a relay, or log for testing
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

  // Build the email MIME content
  const boundary = `----=_Part_${Date.now()}`;
  const fromHeader = config.from_name 
    ? `${config.from_name} <${config.from_email}>` 
    : config.from_email;

  let emailContent = [
    `From: ${fromHeader}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).substring(2)}@${config.host}>`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    html,
    `--${boundary}--`,
  ].join('\r\n');

  // Try sending via Deno's built-in SMTP support using net API
  try {
    const conn = config.encryption === 'ssl'
      ? await Deno.connectTls({ hostname: config.host, port: config.port })
      : await Deno.connect({ hostname: config.host, port: config.port });

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const readResponse = async (): Promise<string> => {
      const buf = new Uint8Array(4096);
      const n = await conn.read(buf);
      return n ? decoder.decode(buf.subarray(0, n)) : '';
    };

    const sendCommand = async (cmd: string): Promise<string> => {
      await conn.write(encoder.encode(cmd + '\r\n'));
      const response = await readResponse();
      console.log(`SMTP: ${cmd.startsWith('AUTH') || cmd.startsWith('PASS') ? cmd.split(' ')[0] + ' ***' : cmd} -> ${response.trim()}`);
      return response;
    };

    // Read server greeting
    const greeting = await readResponse();
    console.log('SMTP greeting:', greeting.trim());

    // EHLO
    await sendCommand(`EHLO ${config.host}`);

    // STARTTLS if needed
    if (config.encryption === 'tls') {
      const tlsResp = await sendCommand('STARTTLS');
      if (tlsResp.startsWith('220')) {
        const tlsConn = await Deno.startTls(conn as Deno.TcpConn, { hostname: config.host });
        // Re-assign for further communication  
        // Note: in Deno, startTls returns a new connection
        await tlsConn.write(encoder.encode(`EHLO ${config.host}\r\n`));
        const buf = new Uint8Array(4096);
        const n = await tlsConn.read(buf);
        if (n) console.log('SMTP TLS EHLO:', decoder.decode(buf.subarray(0, n)).trim());
        
        // Auth
        if (config.username) {
          const authString = btoa(`\0${config.username}\0${config.password}`);
          await tlsConn.write(encoder.encode(`AUTH PLAIN ${authString}\r\n`));
          const authBuf = new Uint8Array(4096);
          const authN = await tlsConn.read(authBuf);
          if (authN) {
            const authResp = decoder.decode(authBuf.subarray(0, authN));
            console.log('SMTP Auth:', authResp.trim());
            if (!authResp.startsWith('235')) {
              tlsConn.close();
              throw new Error(`SMTP Auth failed: ${authResp.trim()}`);
            }
          }
        }

        // MAIL FROM
        await tlsConn.write(encoder.encode(`MAIL FROM:<${config.from_email}>\r\n`));
        const fromBuf = new Uint8Array(4096);
        await tlsConn.read(fromBuf);

        // RCPT TO
        await tlsConn.write(encoder.encode(`RCPT TO:<${to}>\r\n`));
        const rcptBuf = new Uint8Array(4096);
        await tlsConn.read(rcptBuf);

        // DATA
        await tlsConn.write(encoder.encode('DATA\r\n'));
        const dataBuf = new Uint8Array(4096);
        await tlsConn.read(dataBuf);

        // Send email content
        await tlsConn.write(encoder.encode(emailContent + '\r\n.\r\n'));
        const endBuf = new Uint8Array(4096);
        const endN = await tlsConn.read(endBuf);
        const endResp = endN ? decoder.decode(endBuf.subarray(0, endN)) : '';
        console.log('SMTP send result:', endResp.trim());

        await tlsConn.write(encoder.encode('QUIT\r\n'));
        tlsConn.close();

        return {
          success: true,
          message: 'Email sent successfully via SMTP (TLS)',
          email_id: `smtp_${Date.now()}`,
        };
      }
    }

    // Auth for SSL (already encrypted)
    if (config.username) {
      const authString = btoa(`\0${config.username}\0${config.password}`);
      const authResp = await sendCommand(`AUTH PLAIN ${authString}`);
      if (!authResp.startsWith('235')) {
        conn.close();
        throw new Error(`SMTP Auth failed: ${authResp.trim()}`);
      }
    }

    // MAIL FROM
    await sendCommand(`MAIL FROM:<${config.from_email}>`);
    // RCPT TO
    await sendCommand(`RCPT TO:<${to}>`);
    // DATA
    await sendCommand('DATA');
    // Send content
    const dataResp = await sendCommand(emailContent + '\r\n.');
    console.log('SMTP send result:', dataResp.trim());
    
    await sendCommand('QUIT');
    conn.close();

    return {
      success: true,
      message: 'Email sent successfully via SMTP',
      email_id: `smtp_${Date.now()}`,
    };
  } catch (smtpError) {
    console.error('Direct SMTP failed:', smtpError);
    // Return error instead of simulating success
    return {
      success: false,
      message: `SMTP connection failed: ${smtpError instanceof Error ? smtpError.message : 'Unknown error'}`,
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

    // Log email to database (skip for test mode)
    if (!test_mode) {
      const { error: logError } = await supabase
        .from('email_logs')
        .insert({
          closure_id,
          lead_id,
          sender_email: smtp_config?.from_email || from || 'noreply@crm.com',
          recipient_email: to,
          subject,
          body_preview: html.substring(0, 500),
          email_type: email_type || notification_type || 'manual',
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
