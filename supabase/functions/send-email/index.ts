import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const SMTP_TIMEOUT_MS = 20000;
const RESEND_TIMEOUT_MS = 10000;

type SmtpEncryption = 'ssl' | 'tls' | 'none';

interface SmtpConfig {
  host: string;
  port: number;
  encryption: SmtpEncryption | string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

interface NormalizedSmtpConfig {
  host: string;
  port: number;
  encryption: SmtpEncryption;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

interface EmailRequest {
  action?: 'verify_smtp';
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

interface SmtpResolution {
  config: NormalizedSmtpConfig | null;
  source: 'request' | 'integration_settings' | 'tenant_integrations' | 'none';
}

const withTimeout = async <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
  let timeoutId: number | undefined;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${Math.ceil(ms / 1000)}s`)), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
};

const normalizeEncryption = (value?: string): SmtpEncryption => {
  const normalized = value?.toLowerCase();
  if (normalized === 'ssl') return 'ssl';
  if (normalized === 'none') return 'none';
  return 'tls';
};

const normalizeSmtpConfig = (config: SmtpConfig): NormalizedSmtpConfig => {
  const encryption = normalizeEncryption(config.encryption);
  const fallbackPort = encryption === 'ssl' ? 465 : 587;
  return {
    host: config.host.trim(),
    port: Number(config.port) || fallbackPort,
    encryption,
    username: config.username?.trim() || '',
    password: config.password || '',
    from_name: config.from_name?.trim() || 'CRM System',
    from_email: config.from_email?.trim() || '',
  };
};

const buildSmtpClient = (config: NormalizedSmtpConfig) => {
  return new SMTPClient({
    connection: {
      hostname: config.host,
      port: config.port,
      tls: config.encryption === 'ssl',
      auth: config.username ? {
        username: config.username,
        password: config.password,
      } : undefined,
    },
    debug: {
      allowUnsecure: config.encryption === 'none',
      noStartTLS: config.encryption === 'none',
    },
  });
};

async function verifySmtpConnection(config: NormalizedSmtpConfig) {
  // Use denomailer to connect + authenticate, then immediately close.
  // This proves the credentials are valid without raw socket complexity.
  const client = buildSmtpClient(config);
  try {
    // connectAndSend is not exposed, but we can do a lightweight send attempt
    // by connecting the client. The SMTPClient connects on first send,
    // so we use a NOOP-like approach: connect and close.
    // Actually denomailer connects lazily on send(). So let's just send
    // a real verification email to the from_email address itself.
    // Instead, we'll just try to connect by closing — if auth fails it throws.
    await withTimeout(
      client.send({
        from: config.from_name
          ? `${config.from_name} <${config.from_email}>`
          : config.from_email,
        to: config.from_email, // send to self
        subject: 'SMTP Verification Test',
        content: 'This is an automated SMTP verification test from CRM System. You can safely ignore this email.',
        html: '<p>This is an automated SMTP verification test from CRM System. You can safely ignore this email.</p>',
      }),
      SMTP_TIMEOUT_MS,
      'SMTP verification',
    );
    await Promise.resolve(client.close()).catch(() => {});
    
    return {
      host: config.host,
      port: config.port,
      secure: config.encryption !== 'none',
      authenticated: Boolean(config.username),
      encryption: config.encryption,
      encryption_label: config.encryption === 'ssl'
        ? 'SSL/TLS'
        : config.encryption === 'tls'
          ? 'STARTTLS'
          : 'Unencrypted',
    };
  } catch (err) {
    await Promise.resolve(client.close()).catch(() => {});
    throw err;
  }
}

async function resolveSmtpConfig(
  supabase: ReturnType<typeof createClient>,
  providedConfig?: SmtpConfig,
): Promise<SmtpResolution> {
  if (providedConfig?.host) {
    return { config: normalizeSmtpConfig(providedConfig), source: 'request' };
  }

  const { data: smtpSettings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('integration_name', 'smtp')
    .eq('is_enabled', true)
    .maybeSingle();

  if (smtpSettings?.smtp_host) {
    return {
      config: normalizeSmtpConfig({
        host: smtpSettings.smtp_host,
        port: smtpSettings.smtp_port || 587,
        encryption: smtpSettings.smtp_encryption || 'tls',
        username: smtpSettings.smtp_username || '',
        password: smtpSettings.smtp_password_encrypted || '',
        from_name: smtpSettings.smtp_from_name || 'CRM System',
        from_email: smtpSettings.from_email || 'noreply@crm.com',
      }),
      source: 'integration_settings',
    };
  }

  const { data: tenantIntegrations } = await supabase
    .from('tenant_integrations')
    .select('credentials, integration:integrations_master(auth_type, name)')
    .eq('is_enabled', true)
    .eq('connection_status', 'connected')
    .order('updated_at', { ascending: false });

  const smtpIntegration = (tenantIntegrations || []).find((row: any) => {
    const integration = Array.isArray(row.integration) ? row.integration[0] : row.integration;
    return integration?.auth_type === 'smtp' || integration?.name?.toLowerCase?.().includes('smtp');
  }) as { credentials?: Record<string, string> } | undefined;

  const credentials = smtpIntegration?.credentials;
  if (credentials?.host || credentials?.smtp_host) {
    return {
      config: normalizeSmtpConfig({
        host: credentials.smtp_host || credentials.host,
        port: Number(credentials.smtp_port || credentials.port) || 587,
        encryption: credentials.smtp_encryption || credentials.encryption || 'tls',
        username: credentials.smtp_username || credentials.username || '',
        password: credentials.smtp_password || credentials.smtp_password_encrypted || credentials.password || '',
        from_name: credentials.smtp_from_name || credentials.from_name || 'CRM System',
        from_email: credentials.from_email || 'noreply@crm.com',
      }),
      source: 'tenant_integrations',
    };
  }

  return { config: null, source: 'none' };
}

async function sendSmtpEmail(
  config: NormalizedSmtpConfig,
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

  const client = buildSmtpClient(config);

  try {
    await withTimeout(
      client.send({
        from: config.from_name
          ? `${config.from_name} <${config.from_email}>`
          : config.from_email,
        to: to,
        subject: subject,
        content: 'auto',
        html: html,
      }),
      SMTP_TIMEOUT_MS,
      'SMTP send',
    );

    await Promise.resolve(client.close()).catch(() => {});

    return {
      success: true,
      message: 'Email sent successfully via SMTP',
      email_id: `smtp_${Date.now()}`,
    };
  } catch (smtpError) {
    console.error('SMTP send failed:', smtpError);
    await Promise.resolve(client.close()).catch(() => {});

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
      action,
      to,
      subject,
      html,
      from,
      closure_id,
      lead_id,
      email_type,
      notification_type,
      module_source: _module_source,
      attachments,
      test_mode,
      smtp_config,
    }: EmailRequest = await req.json();

    if (action !== 'verify_smtp' && (!to || !subject || !html)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: to, subject, html' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const smtpResolution = await resolveSmtpConfig(supabase, smtp_config);

    if (action === 'verify_smtp') {
      if (!smtpResolution.config) {
        return new Response(
          JSON.stringify({ success: false, error: 'No SMTP configuration found to verify.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('Verifying SMTP:', {
        host: smtpResolution.config.host,
        port: smtpResolution.config.port,
        encryption: smtpResolution.config.encryption,
      });

      const verification = await verifySmtpConnection(smtpResolution.config);

      return new Response(JSON.stringify({
        success: true,
        message: 'SMTP verification completed successfully. A test email was sent to the sender address.',
        source: smtpResolution.source,
        verification,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    let emailResult: { success: boolean; message: string; email_id?: string | null; demo?: boolean } = {
      success: false,
      message: '',
    };
    let senderEmail = from || 'noreply@crm.com';

    if (smtpResolution.config) {
      console.log(`Using SMTP configuration from ${smtpResolution.source}`);
      senderEmail = smtpResolution.config.from_email || senderEmail;
      emailResult = await sendSmtpEmail(smtpResolution.config, to, subject, html, attachments);
    } else {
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
          signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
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

    // Log email to database
    const { error: logError } = await supabase
      .from('email_logs')
      .insert({
        closure_id,
        lead_id,
        sender_email: senderEmail,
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
