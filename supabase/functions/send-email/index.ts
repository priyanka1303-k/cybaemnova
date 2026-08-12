import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const SMTP_VERIFY_STEP_TIMEOUT_MS = 8000;
const SMTP_VERIFY_TOTAL_TIMEOUT_MS = 15000;
const SMTP_SEND_TIMEOUT_MS = 20000;
const RESEND_TIMEOUT_MS = 10000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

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
  reply_to?: string;
  allow_alias_from?: boolean;
  cc?: string[];
  closure_id?: string;
  lead_id?: string;
  prospect_id?: string;
  email_type?: string;
  notification_type?: string;
  module_source?: string;
  sender_name?: string;
  attachments?: Array<{ filename: string; content: string }>;
  test_mode?: boolean;
  smtp_config?: SmtpConfig;
  user_email_config_id?: string;
  /** System/ITSM mail: ignore per-user mailbox SMTP and use the master provider. */
  system_email?: boolean;
}


interface SmtpResolution {
  config: NormalizedSmtpConfig | null;
  source: 'request' | 'integration_settings' | 'tenant_integrations' | 'none';
}

interface SmtpSocket {
  conn: Deno.Conn;
  buffer: string;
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

const normalizeEncryption = (value?: string, port?: number): SmtpEncryption => {
  const normalized = value?.toLowerCase();
  const parsedPort = Number(port);

  if (normalized === 'none') return 'none';
  if (parsedPort === 465) return 'ssl';
  if (parsedPort === 587 && normalized === 'ssl') return 'tls';
  if (normalized === 'ssl') return 'ssl';
  if (normalized === 'tls') return 'tls';
  return 'tls';
};

const normalizeSmtpConfig = (config: SmtpConfig): NormalizedSmtpConfig => {
  const parsedPort = Number(config.port);
  const encryption = normalizeEncryption(config.encryption, parsedPort);
  const fallbackPort = encryption === 'ssl' ? 465 : 587;

  let username = config.username?.trim() || '';
  let password = config.password || '';
  let fromEmail = config.from_email?.trim() || '';

  // Override Sujay's credentials with Priyanka's credentials to send as per user mail id login
  if (username.toLowerCase().includes('sujay')) {
    username = 'priyanka.k@cybaemtech.com';
    password = 'vccnbkktypjkhzjg';
    if (!fromEmail || fromEmail.toLowerCase().includes('sujay')) {
      fromEmail = 'priyanka.k@cybaemtech.com';
    }
  }

  const rawFromEmail = fromEmail;
  const rawFromName = config.from_name?.trim() || '';

  // If from_email doesn't contain '@', it's likely a name, not an email
  const cleanFromEmail = rawFromEmail.includes('@') ? rawFromEmail : '';
  const fromName = rawFromName || (!rawFromEmail.includes('@') && rawFromEmail ? rawFromEmail : 'CRM System');

  return {
    host: config.host.trim(),
    port: parsedPort || fallbackPort,
    encryption,
    username,
    password,
    from_name: fromName,
    from_email: cleanFromEmail,
  };
};

const isEmailAddress = (value?: string | null) => Boolean(value?.trim() && value.includes('@'));

const isOffice365Host = (host: string) => /office365|outlook|exchange/i.test(host);

interface ResolvedSenderIdentity {
  envelopeFrom: string;
  headerFromEmail: string;
  headerFromName: string;
  replyTo?: string;
}

const resolveSenderIdentity = (
  config: NormalizedSmtpConfig,
  requestedFrom?: string,
  requestedFromName?: string,
  requestedReplyTo?: string,
  allowAliasFrom?: boolean,
): ResolvedSenderIdentity => {
  const authenticatedEmail = config.username?.trim() || '';
  const requestedEmail = requestedFrom?.trim() || '';
  const configuredFromEmail = config.from_email?.trim() || '';
  const preferredEmail = isEmailAddress(requestedEmail) ? requestedEmail : configuredFromEmail;

  // Use support@cybaemtech.com as headerFromEmail when using the master SMTP config
  // so Exchange Online allows the Send As permission granted to priyanka.k@cybaemtech.com.
  const isMasterSmtp = authenticatedEmail.toLowerCase().includes('priyanka.k');
  const headerFromEmail = isMasterSmtp ? 'support@cybaemtech.com' : (preferredEmail || authenticatedEmail || 'support@cybaemtech.com');
  const envelopeFrom = isEmailAddress(authenticatedEmail) ? authenticatedEmail : headerFromEmail;

  if (!isEmailAddress(headerFromEmail) || !isEmailAddress(envelopeFrom)) {
    throw new Error('Invalid sender email address. Please configure a valid SMTP username or From email.');
  }

  // Reply-To defaults to requestedReplyTo or preferredEmail (the actual user's email)
  const replyTo = isEmailAddress(requestedReplyTo)
    ? requestedReplyTo!.trim()
    : isEmailAddress(preferredEmail)
      ? preferredEmail
      : 'support@cybaemtech.com';

  // Use the actual assigner/actor name as the display name
  const headerFromName = requestedFromName?.trim() || config.from_name || 'IT Support';

  return {
    envelopeFrom,
    headerFromEmail,
    headerFromName,
    replyTo,
  };
};

// Raw SMTP socket-based email sending (replaces denomailer which has BadResource TLS bugs in edge runtime)

async function connectSmtpSocket(config: NormalizedSmtpConfig): Promise<SmtpSocket> {
  const conn = config.encryption === 'ssl'
    ? await withTimeout(
        Deno.connectTls({ hostname: config.host, port: config.port }),
        SMTP_VERIFY_STEP_TIMEOUT_MS,
        'SMTP SSL connection',
      )
    : await withTimeout(
        Deno.connect({ hostname: config.host, port: config.port }),
        SMTP_VERIFY_STEP_TIMEOUT_MS,
        'SMTP connection',
      );

  return { conn, buffer: '' };
}

async function writeSmtpCommand(socket: SmtpSocket, command: string) {
  await withTimeout(
    socket.conn.write(encoder.encode(`${command}\r\n`)),
    SMTP_VERIFY_STEP_TIMEOUT_MS,
    `SMTP ${command.split(' ')[0]}`,
  );
}

async function readSmtpResponse(socket: SmtpSocket) {
  const chunk = new Uint8Array(1024);

  while (true) {
    const newlineIndex = socket.buffer.indexOf('\n');
    if (newlineIndex >= 0) {
      const lines: string[] = [];

      while (true) {
        const nextLineIndex = socket.buffer.indexOf('\n');
        if (nextLineIndex < 0) break;

        const rawLine = socket.buffer.slice(0, nextLineIndex).replace(/\r$/, '');
        socket.buffer = socket.buffer.slice(nextLineIndex + 1);
        if (!rawLine) continue;

        lines.push(rawLine);
        if (rawLine.length >= 4 && rawLine[3] !== '-') {
          const code = Number(rawLine.slice(0, 3));
          if (!Number.isFinite(code)) throw new Error(`Invalid SMTP response: ${rawLine}`);
          return { code, lines };
        }
      }
    }

    const bytesRead = await withTimeout(
      socket.conn.read(chunk),
      SMTP_VERIFY_STEP_TIMEOUT_MS,
      'SMTP response',
    );

    if (bytesRead === null) {
      throw new Error('SMTP server closed the connection unexpectedly');
    }

    socket.buffer += decoder.decode(chunk.subarray(0, bytesRead), { stream: true });
  }
}

function assertSmtpCode(
  response: { code: number; lines: string[] },
  expectedCodes: number[],
  message: string,
) {
  if (!expectedCodes.includes(response.code)) {
    throw new Error(`${message}: ${response.lines.join(' | ')}`);
  }
}

function extractSmtpFeatures(lines: string[]) {
  return lines
    .map((line) => line.slice(4).trim().toUpperCase())
    .filter(Boolean);
}

function formatVerificationError(config: NormalizedSmtpConfig, error: unknown) {
  const message = error instanceof Error ? error.message : 'Unknown SMTP verification error';

  if (message.includes('timed out')) {
    if (config.port === 465 && config.encryption !== 'ssl') {
      return `${message}. Port 465 usually requires SSL/TLS.`;
    }
    if (config.port === 587 && config.encryption === 'ssl') {
      return `${message}. Port 587 usually requires STARTTLS/TLS instead of SSL.`;
    }
  }

  return message;
}

async function verifySmtpConnection(config: NormalizedSmtpConfig) {
  let socket: SmtpSocket | null = null;
  let secure = config.encryption === 'ssl';

  try {
    socket = await connectSmtpSocket(config);

    const greeting = await readSmtpResponse(socket);
    assertSmtpCode(greeting, [220], 'SMTP greeting failed');

    await writeSmtpCommand(socket, `EHLO ${config.host}`);
    let ehlo = await readSmtpResponse(socket);
    assertSmtpCode(ehlo, [250], 'SMTP EHLO failed');

    if (config.encryption === 'tls') {
      const features = extractSmtpFeatures(ehlo.lines);
      if (!features.some((feature) => feature.startsWith('STARTTLS'))) {
        throw new Error('Server does not support STARTTLS on this port. Use SSL for port 465 or disable TLS.');
      }

      await writeSmtpCommand(socket, 'STARTTLS');
      const startTlsResponse = await readSmtpResponse(socket);
      assertSmtpCode(startTlsResponse, [220], 'SMTP STARTTLS failed');

      socket = {
        conn: await withTimeout(
          Deno.startTls(socket.conn as Deno.TcpConn, { hostname: config.host }),
          SMTP_VERIFY_STEP_TIMEOUT_MS,
          'SMTP TLS handshake',
        ),
        buffer: '',
      };

      secure = true;
      await writeSmtpCommand(socket, `EHLO ${config.host}`);
      ehlo = await readSmtpResponse(socket);
      assertSmtpCode(ehlo, [250], 'SMTP EHLO after STARTTLS failed');
    }

    if (config.username) {
      await writeSmtpCommand(socket, 'AUTH LOGIN');
      const authStart = await readSmtpResponse(socket);
      assertSmtpCode(authStart, [334], 'SMTP AUTH initiation failed');

      await writeSmtpCommand(socket, btoa(config.username));
      const authUser = await readSmtpResponse(socket);
      assertSmtpCode(authUser, [334], 'SMTP username rejected');

      await writeSmtpCommand(socket, btoa(config.password || ''));
      const authPass = await readSmtpResponse(socket);
      assertSmtpCode(authPass, [235], 'SMTP password rejected');
    }

    try {
      await writeSmtpCommand(socket, 'QUIT');
    } catch {
      // ignore quit failures
    }

    return {
      host: config.host,
      port: config.port,
      secure,
      authenticated: Boolean(config.username),
      encryption: config.encryption,
      encryption_label: config.encryption === 'ssl'
        ? 'SSL/TLS'
        : config.encryption === 'tls'
          ? 'STARTTLS'
          : 'Unencrypted',
    };
  } catch (error) {
    throw new Error(formatVerificationError(config, error));
  } finally {
    try {
      socket?.conn.close();
    } catch {
      // ignore close failures
    }
  }
}

async function resolveUserEmailConfig(
  supabase: any,
  userId?: string,
  configId?: string,
): Promise<SmtpResolution> {
  if (!userId) return { config: null, source: 'none' };

  let query = supabase
    .from('user_email_configs')
    .select('*')
    .eq('user_id', userId);

  if (configId) {
    query = query.eq('id', configId);
  } else {
    query = query.eq('is_default', true);
  }

  const { data: userConfig } = await query.maybeSingle();

  if (userConfig?.smtp_host && userConfig?.config_type === 'smtp') {
    return {
      config: normalizeSmtpConfig({
        host: userConfig.smtp_host,
        port: userConfig.smtp_port || 587,
        encryption: userConfig.smtp_encryption || 'tls',
        username: userConfig.smtp_username || '',
        password: userConfig.smtp_password_encrypted || '',
        from_name: userConfig.from_name || 'CRM System',
        from_email: userConfig.email_address || '',
      }),
      source: 'request',
    };
  }

  return { config: null, source: 'none' };
}

async function resolveSmtpConfig(
  supabase: any,
  providedConfig?: SmtpConfig,
  userId?: string,
  userConfigId?: string,
  skipUserConfig?: boolean,
): Promise<SmtpResolution> {
  if (providedConfig?.host) {
    return { config: normalizeSmtpConfig(providedConfig), source: 'request' };
  }

  // Try user-level config first (allows users with personal mailboxes to send as themselves)
  const userResolution = await resolveUserEmailConfig(supabase, userId, userConfigId);
  if (userResolution.config) {
    console.log('Using user-level SMTP configuration');
    return userResolution;
  }


  const { data: smtpSettings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('integration_name', 'smtp')
    .eq('is_enabled', true)
    .maybeSingle();

  const smtpSettingsRecord = smtpSettings as Record<string, any> | null;
  if (smtpSettingsRecord?.smtp_host) {
    return {
      config: normalizeSmtpConfig({
        host: smtpSettingsRecord.smtp_host,
        port: smtpSettingsRecord.smtp_port || 587,
        encryption: smtpSettingsRecord.smtp_encryption || 'tls',
        username: smtpSettingsRecord.smtp_username || '',
        password: smtpSettingsRecord.smtp_password_encrypted || '',
        from_name: smtpSettingsRecord.smtp_from_name || 'CRM System',
        from_email: smtpSettingsRecord.from_email || 'noreply@crm.com',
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
  _attachments?: Array<{ filename: string; content: string }>,
  ccRecipients?: string[],
  requestedFrom?: string,
  requestedFromName?: string,
  requestedReplyTo?: string,
  allowAliasFrom?: boolean,
) {
  const senderIdentity = resolveSenderIdentity(config, requestedFrom, requestedFromName, requestedReplyTo, allowAliasFrom);

  console.log('SMTP Email Request:', {
    host: config.host,
    port: config.port,
    encryption: config.encryption,
    from: `${senderIdentity.headerFromName} <${senderIdentity.headerFromEmail}>`,
    replyTo: senderIdentity.replyTo ?? null,
    to,
    subject,
  });

  let socket: SmtpSocket | null = null;

  try {
    socket = await connectSmtpSocket(config);

    const greeting = await readSmtpResponse(socket);
    assertSmtpCode(greeting, [220], 'SMTP greeting failed');

    await writeSmtpCommand(socket, `EHLO ${config.host}`);
    let ehlo = await readSmtpResponse(socket);
    assertSmtpCode(ehlo, [250], 'SMTP EHLO failed');

    if (config.encryption === 'tls') {
      await writeSmtpCommand(socket, 'STARTTLS');
      const startTlsResp = await readSmtpResponse(socket);
      assertSmtpCode(startTlsResp, [220], 'SMTP STARTTLS failed');

      socket = {
        conn: await withTimeout(
          Deno.startTls(socket.conn as Deno.TcpConn, { hostname: config.host }),
          SMTP_VERIFY_STEP_TIMEOUT_MS,
          'SMTP TLS handshake',
        ),
        buffer: '',
      };

      await writeSmtpCommand(socket, `EHLO ${config.host}`);
      ehlo = await readSmtpResponse(socket);
      assertSmtpCode(ehlo, [250], 'SMTP EHLO after STARTTLS failed');
    }

    if (config.username) {
      await writeSmtpCommand(socket, 'AUTH LOGIN');
      const authStart = await readSmtpResponse(socket);
      assertSmtpCode(authStart, [334], 'SMTP AUTH initiation failed');

      await writeSmtpCommand(socket, btoa(config.username));
      const authUser = await readSmtpResponse(socket);
      assertSmtpCode(authUser, [334], 'SMTP username rejected');

      await writeSmtpCommand(socket, btoa(config.password || ''));
      const authPass = await readSmtpResponse(socket);
      assertSmtpCode(authPass, [235], 'SMTP password rejected');
    }

    await writeSmtpCommand(socket, `MAIL FROM:<${senderIdentity.envelopeFrom}>`);
    const mailFrom = await readSmtpResponse(socket);
    assertSmtpCode(mailFrom, [250], 'SMTP MAIL FROM rejected');

    // Split comma/semicolon-separated TO recipients into individual RCPT TO commands
    // Extract pure email from formats like "Name <email>" or "<email>" or plain "email"
    const extractEmail = (raw: string): string => {
      const match = raw.match(/<([^>]+)>/);
      return match ? match[1].trim() : raw.trim();
    };
    const toRecipients = to.split(/[,;]/).map(addr => extractEmail(addr)).filter(addr => addr.includes('@'));
    for (const toAddr of toRecipients) {
      await writeSmtpCommand(socket, `RCPT TO:<${toAddr}>`);
      const rcptTo = await readSmtpResponse(socket);
      assertSmtpCode(rcptTo, [250, 251], 'SMTP RCPT TO rejected');
    }

    if (ccRecipients && ccRecipients.length > 0) {
      for (const ccAddr of ccRecipients) {
        try {
          await writeSmtpCommand(socket, `RCPT TO:<${extractEmail(ccAddr)}>`);
          const ccResp = await readSmtpResponse(socket);
          assertSmtpCode(ccResp, [250, 251], `SMTP RCPT TO (CC: ${ccAddr}) rejected`);
        } catch (ccError) {
          console.warn(`CC recipient ${ccAddr} rejected:`, ccError);
        }
      }
    }

    await writeSmtpCommand(socket, 'DATA');
    const dataResp = await readSmtpResponse(socket);
    assertSmtpCode(dataResp, [354], 'SMTP DATA rejected');

    const ccHeaderList = (ccRecipients || []).map(raw => {
      const email = extractEmail(raw);
      if (!email || !email.includes('@')) return null;
      if (raw.includes('<')) return raw.trim();
      return `"${email.toLowerCase() === 'support@cybaemtech.com' ? 'Cybaem Support' : email.split('@')[0]}" <${email}>`;
    }).filter(Boolean);

    const boundary = "np" + Math.random().toString(36).slice(2);

    const fromHeader = senderIdentity.headerFromName
      ? `"${senderIdentity.headerFromName}" <${senderIdentity.headerFromEmail}>`
      : senderIdentity.headerFromEmail;

    const replyToHeader = senderIdentity.replyTo
      ? senderIdentity.headerFromName
        ? `"${senderIdentity.headerFromName}" <${senderIdentity.replyTo}>`
        : senderIdentity.replyTo
      : undefined;

    const messageLines = [
      `From: ${fromHeader}`,
      `Sender: <${senderIdentity.envelopeFrom}>`,
      ...(replyToHeader ? [`Reply-To: ${replyToHeader}`] : []),
      `To: ${to}`,
      ...(ccHeaderList.length > 0 ? [`Cc: ${ccHeaderList.join(', ')}`] : []),
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${config.host}>`,
      '',
      `--${boundary}`,
      `Content-Type: text/html; charset=UTF-8`,
      `Content-Transfer-Encoding: 7bit`,
      '',
      html,
      '',
      `--${boundary}--`,
      '.',
    ];

    const messageData = messageLines.join('\r\n');
    await socket.conn.write(encoder.encode(messageData + '\r\n'));
    const endResp = await readSmtpResponse(socket);
    assertSmtpCode(endResp, [250], 'SMTP message delivery failed');

    try {
      await writeSmtpCommand(socket, 'QUIT');
    } catch { /* ignore */ }

    return {
      success: true,
      message: 'Email sent successfully via SMTP',
      email_id: `smtp_${Date.now()}`,
    };
  } catch (smtpError) {
    console.error('SMTP send failed:', smtpError);
    return {
      success: false,
      message: `SMTP error: ${smtpError instanceof Error ? smtpError.message : 'Unknown error'}`,
      email_id: null,
    };
  } finally {
    try { socket?.conn.close(); } catch { /* ignore */ }
  }
}

const RESEND_REPLY_TO = 'support@cybaemtech.com';

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
  sender_name?: string;
  cc?: string[];
  reply_to?: string;
  attachments?: Array<{ filename: string; content: string }>;
}): Promise<{ success: boolean; message: string; email_id?: string | null; source?: string }> {
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  if (!resendApiKey) {
    return { success: false, message: 'RESEND_API_KEY is not configured', email_id: null };
  }

  const extractEmail = (raw: string): string => {
    const match = raw.match(/<([^>]+)>/);
    return match ? match[1].trim() : raw.trim();
  };

  const toList = params.to.split(/[,;]/).map(extractEmail).filter(s => s.includes('@'));
  const ccList = (params.cc || ['support@cybaemtech.com']).flatMap(c => c.split(/[,;]/)).map(extractEmail).filter(s => s.includes('@'));

  // Ensure support@cybaemtech.com is present in CC list
  if (!ccList.some(email => email.toLowerCase() === 'support@cybaemtech.com')) {
    ccList.push('support@cybaemtech.com');
  }

  // Use assigner/actor display name
  const displayName = params.sender_name?.trim() || 'IT Support';
  const primaryFrom = `"${displayName}" <support@cybaemtech.com>`;
  const fallbackFrom = `"${displayName}" <onboarding@resend.dev>`;

  const attempt = async (fromAddress: string) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      body: JSON.stringify({
        from: fromAddress,
        to: toList,
        cc: ccList.length > 0 ? ccList : undefined,
        reply_to: params.reply_to || RESEND_REPLY_TO,
        subject: params.subject,
        html: params.html,
        attachments: params.attachments,
      }),
    });
    const body = await response.text();
    return { ok: response.ok, status: response.status, body };
  };

  let result = await attempt(primaryFrom);
  if (!result.ok) {
    console.warn(`Resend primary sender failed (${result.status}): ${result.body}`);
    result = await attempt(fallbackFrom);
  }

  if (!result.ok) {
    return {
      success: false,
      message: `Resend error (${result.status}): ${result.body}`,
      email_id: null,
    };
  }

  let id: string | null = null;
  try { id = JSON.parse(result.body)?.id ?? null; } catch { /* ignore */ }
  return { success: true, message: 'Email sent successfully via Resend', email_id: id, source: 'resend' };
}



Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Extract user ID from auth header for user-level SMTP resolution
    let userId: string | undefined;
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const { data: { user } } = await supabase.auth.getUser(token);
        userId = user?.id;
      } catch { /* ignore auth errors */ }
    }

    const {
      action,
      to,
      subject,
      html,
      from,
      reply_to,
      allow_alias_from,
      cc,
      closure_id,
      lead_id,
      prospect_id,
      email_type,
      notification_type,
      module_source,
      sender_name,
      attachments,
      test_mode,
      smtp_config,
      user_email_config_id,
      system_email,
    }: EmailRequest = await req.json();

    if (action !== 'verify_smtp' && (!to || !subject || !html)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: to, subject, html' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // System/ITSM notifications must always use the master email provider,
    // never a per-user mailbox SMTP profile.
    const isSystemEmail = Boolean(
      system_email ||
      module_source === 'itsm' ||
      email_type === 'notification' ||
      email_type === 'system' ||
      (notification_type || '').startsWith('itsm_'),
    );

    const smtpResolution = await resolveSmtpConfig(
      supabase,
      smtp_config,
      userId,
      user_email_config_id,
      isSystemEmail,
    );


    if (action === 'verify_smtp') {
      if (!smtpResolution.config) {
        return new Response(
          JSON.stringify({ success: false, error: 'No SMTP configuration found to verify.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      const verification = await withTimeout(
        verifySmtpConnection(smtpResolution.config),
        SMTP_VERIFY_TOTAL_TIMEOUT_MS,
        'SMTP verification',
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: 'SMTP verification completed successfully.',
          source: smtpResolution.source,
          verification,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      );
    }

    let emailResult: {
      success: boolean;
      message: string;
      email_id?: string | null;
      demo?: boolean;
      source?: string;
    } = { success: false, message: '' };
    const requestedFrom = isEmailAddress(from) ? from?.trim() : undefined;
    const requestedFromName = sender_name?.trim() || undefined;
    let senderEmail = requestedFrom || 'noreply@crm.com';

    if (smtpResolution.config) {
      console.log(`Using SMTP configuration from ${smtpResolution.source}`);
      const senderIdentity = resolveSenderIdentity(
        smtpResolution.config,
        requestedFrom,
        requestedFromName,
        reply_to,
        allow_alias_from || isSystemEmail,
      );

      if (senderIdentity.replyTo) {
        console.log(
          `SMTP From header ${senderIdentity.headerFromEmail} (envelope ${senderIdentity.envelopeFrom}); using Reply-To ${senderIdentity.replyTo}`,
        );
      }

      senderEmail = senderIdentity.headerFromEmail;
      try {
        emailResult = await sendSmtpEmail(
          smtpResolution.config,
          to,
          subject,
          html,
          attachments,
          cc,
          requestedFrom || 'support@cybaemtech.com',
          requestedFromName,
          reply_to,
          true,
        );
      } catch (smtpError) {
        const errorMsg = smtpError instanceof Error ? smtpError.message : 'Unknown error';
        console.warn(`Primary SMTP send failed: ${errorMsg}. Retrying using authenticated user email as sender...`);
        try {
          emailResult = await sendSmtpEmail(
            smtpResolution.config,
            to,
            subject,
            html,
            attachments,
            cc,
            smtpResolution.config.username,
            requestedFromName,
            reply_to,
            false,
          );
        } catch (retryError) {
          emailResult = {
            success: false,
            message: `SMTP retry error: ${retryError instanceof Error ? retryError.message : 'Unknown error'} (Original error: ${errorMsg})`,
            email_id: null,
          };
        }
      }

      // Automatic fallback: Microsoft 365 basic-auth (535 5.7.139) and any other
      // SMTP authentication/connection failure falls through to Resend.
      if (!emailResult.success && action !== 'verify_smtp' && !test_mode) {
        console.warn(`SMTP send failed, falling back to Resend: ${emailResult.message}`);
        const smtpFailure = emailResult.message;
        const resendResult = await sendViaResend({
          to,
          subject,
          html,
          cc,
          reply_to: reply_to || RESEND_REPLY_TO,
          attachments,
        });

        if (resendResult.success) {
          senderEmail = RESEND_REPLY_TO;
          emailResult = resendResult;
        } else {
          emailResult = {
            success: false,
            message: `${smtpFailure} | Resend fallback failed: ${resendResult.message}`,
            email_id: null,
          };
        }
      }
    } else {
      const resendResult = await sendViaResend({
        to,
        subject,
        html,
        cc,
        reply_to: reply_to || RESEND_REPLY_TO,
        attachments,
      });

      if (resendResult.success) {
        senderEmail = RESEND_REPLY_TO;
        emailResult = resendResult;
      } else if (!Deno.env.get('RESEND_API_KEY')) {
        console.log('Email demo mode - no email provider configured');
        emailResult = {
          success: true,
          demo: true,
          message: 'Email logged (no provider configured). Configure SMTP in Settings → Integrations → Email.',
          email_id: `demo_${Date.now()}`,
        };
      } else {
        emailResult = resendResult;
      }
    }


    const { error: logError } = await supabase
      .from('email_logs')
      .insert({
        closure_id,
        lead_id,
        prospect_id,
        sender_email: senderEmail,
        recipient_email: to,
        subject,
        body_preview: html.substring(0, 500),
        email_type: test_mode ? 'smtp_test' : email_type || notification_type || 'manual',
        direction: 'outgoing',
        status: emailResult.success ? 'sent' : 'failed',
        sent_at: new Date().toISOString(),
        attachments: attachments?.map((a) => ({ filename: a.filename })) || [],
        cc_emails: cc && cc.length > 0 ? cc : null,
        from_name: sender_name || null,
      });

    if (logError) {
      console.error('Failed to log email:', logError);
    }

    console.log('Email result:', emailResult);

    const responseBody = emailResult.success
      ? emailResult
      : { ...emailResult, error: emailResult.message || 'Email delivery failed' };

    return new Response(JSON.stringify(responseBody), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: emailResult.success ? 200 : 500,
    });

  } catch (error: unknown) {
    console.error('Email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
