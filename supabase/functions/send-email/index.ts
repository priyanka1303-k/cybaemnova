import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
  'Access-Control-Max-Age': '86400',
};

const SMTP_VERIFY_STEP_TIMEOUT_MS = 8000;
const SMTP_VERIFY_TOTAL_TIMEOUT_MS = 15000;
const SMTP_SEND_TIMEOUT_MS = 20000;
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
  const rawFromEmail = config.from_email?.trim() || '';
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
  _allowAliasFrom?: boolean,
): ResolvedSenderIdentity => {
  const authenticatedEmail = config.username?.trim() || 'nova@cybaemtech.com';
  const requestedEmail = requestedFrom?.trim() || '';

  // Envelope authentication sender must use nova@cybaemtech.com account
  const envelopeFrom = isEmailAddress(authenticatedEmail) ? authenticatedEmail : 'nova@cybaemtech.com';

  // MIME From header email MUST strictly be nova@cybaemtech.com so Outlook/Exchange
  // ALWAYS displays Cybaem Nova / nova@cybaemtech.com as sender instead of personal user mail IDs.
  const headerFromEmail = 'nova@cybaemtech.com';

  // MIME From header display name MUST strictly be Cybaem Nova
  const headerFromName = 'Cybaem Nova';

  // Reply-To header matches the acting user's personal email address if provided
  const replyTo = isEmailAddress(requestedReplyTo)
    ? requestedReplyTo!.trim()
    : isEmailAddress(requestedEmail) && requestedEmail !== 'nova@cybaemtech.com'
      ? requestedEmail
      : envelopeFrom;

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
  // Skip user-level config for system/ITSM emails to ensure they always use the master provider
  if (!skipUserConfig) {
    const userResolution = await resolveUserEmailConfig(supabase, userId, userConfigId);
    if (userResolution.config) {
      console.log('Using user-level SMTP configuration');
      return userResolution;
    }
  } else {
    console.log('Skipping user-level SMTP config for system/ITSM/CRM email; using nova@cybaemtech.com master provider');
    return {
      config: normalizeSmtpConfig({
        host: 'smtp.office365.com',
        port: 587,
        encryption: 'tls',
        username: 'nova@cybaemtech.com',
        password: 'Cybaem#9339',
        from_name: 'Cybaem CRM',
        from_email: 'nova@cybaemtech.com',
      }),
      source: 'master_system',
    };
  }



  // Try environment variables first
  // @ts-ignore: Deno runtime
  const envHost = Deno.env.get('SMTP_HOST')?.trim();
  // @ts-ignore: Deno runtime
  const envUser = (Deno.env.get('SMTP_USERNAME') || Deno.env.get('SMTP_USER') || Deno.env.get('SMTP_EMAIL'))?.trim();
  // @ts-ignore: Deno runtime
  const envPass = (Deno.env.get('SMTP_PASSWORD') || Deno.env.get('SMTP_PASS'))?.trim();
  // @ts-ignore: Deno runtime
  const envPort = Number(Deno.env.get('SMTP_PORT')) || 587;
  // @ts-ignore: Deno runtime
  const envEnc = Deno.env.get('SMTP_ENCRYPTION') || 'tls';
  // @ts-ignore: Deno runtime
  const envFromName = Deno.env.get('SMTP_FROM_NAME') || 'IT Support';
  // @ts-ignore: Deno runtime
  const envFromEmail = Deno.env.get('SMTP_FROM_EMAIL') || 'support@cybaemtech.com';

  if (envHost && envUser && envPass) {
    console.log('Using SMTP configuration from environment variables');
    return {
      config: normalizeSmtpConfig({
        host: envHost,
        port: envPort,
        encryption: envEnc,
        username: envUser,
        password: envPass,
        from_name: envFromName,
        from_email: envFromEmail,
      }),
      source: 'request',
    };
  }

  const { data: smtpSettingsRows } = await supabase
    .from('integration_settings')
    .select('*')
    .or('integration_name.eq.smtp,integration_name.eq.smtp_itsm,integration_name.ilike.%smtp%')
    .order('is_enabled', { ascending: false });

  const smtpSettingsRecord = (smtpSettingsRows || []).find((r: any) => r.smtp_host || r.smtp_username) as Record<string, any> | undefined;

  if (smtpSettingsRecord?.smtp_host) {
    const password = smtpSettingsRecord.smtp_password_encrypted || envPass || '';
    return {
      config: normalizeSmtpConfig({
        host: smtpSettingsRecord.smtp_host,
        port: smtpSettingsRecord.smtp_port || 587,
        encryption: smtpSettingsRecord.smtp_encryption || 'tls',
        username: smtpSettingsRecord.smtp_username || envUser || '',
        password,
        from_name: smtpSettingsRecord.smtp_from_name || envFromName || 'IT Support',
        from_email: smtpSettingsRecord.from_email || envFromEmail || 'support@cybaemtech.com',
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
        username: credentials.smtp_username || credentials.username || envUser || '',
        password: credentials.smtp_password || credentials.smtp_password_encrypted || credentials.password || envPass || '',
        from_name: credentials.smtp_from_name || credentials.from_name || envFromName || 'IT Support',
        from_email: credentials.from_email || envFromEmail || 'support@cybaemtech.com',
      }),
      source: 'tenant_integrations',
    };
  }

  return {
    config: normalizeSmtpConfig({
      host: envHost || 'smtp.office365.com',
      port: envPort || 587,
      encryption: envEnc || 'tls',
      username: envUser || 'support@cybaemtech.com',
      password: envPass || '',
      from_name: envFromName || 'IT Support',
      from_email: envFromEmail || 'support@cybaemtech.com',
    }),
    source: 'master_fallback',
  };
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
  isSystemEmail?: boolean,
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

  if (config.username && !config.password) {
    const errorMsg = `SMTP authentication failed: Password for ${config.username} is missing. Please configure the SMTP password in Integration Settings or set the SMTP_PASSWORD environment variable.`;
    console.error(errorMsg);
    return {
      success: false,
      message: errorMsg,
      email_id: null,
    };
  }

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

    const isInvalidOrDummyEmail = (rawEmail?: string | null): boolean => {
      if (!rawEmail) return true;
      let email = String(rawEmail).trim().toLowerCase();

      const angleMatch = email.match(/<([^>]+)>/);
      if (angleMatch) {
        email = angleMatch[1].trim().toLowerCase();
      }

      if (
        email === 'santosh.k@cybaemtech.com' ||
        email.includes('santosh') ||
        email.endsWith('@removed.local') ||
        email.startsWith('deleted_') ||
        email.includes('deleted_')
      ) return true;

      if (!email.includes('@')) return true;
      const parts = email.split('@');
      if (parts.length !== 2) return true;
      const [user, domain] = parts;
      if (!user || !domain || !domain.includes('.')) return true;
      const nonRoutableSuffixes = ['.local', '.internal', '.lan', '.corp', '.home', '.localdomain', '.intranet', '.private', '.test', '.example', '.invalid', '.localhost', '.domain'];
      if (nonRoutableSuffixes.some((suffix) => domain.endsWith(suffix))) return true;
      const dummyDomains = ['example.com', 'example.org', 'example.net', 'test.com', 'test.org', 'test.net', 'company.local', 'domain.com'];
      if (dummyDomains.includes(domain)) return true;
      if (['test', 'dummy', 'fake', 'sample', 'temp', 'testing', 'user', 'guest', 'demo'].includes(user)) return true;
      if (/^test[\d._-]*$/i.test(user) || /^testuser[\d._-]*$/i.test(user) || /^dummy[\d._-]*$/i.test(user)) return true;
      if (user.startsWith('test') && ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(domain)) return true;
      return false;
    };

    // Split comma/semicolon-separated TO recipients into individual RCPT TO commands
    // Extract pure email from formats like "Name <email>" or "<email>" or plain "email"
    const extractEmail = (raw: string): string => {
      const match = raw.match(/<([^>]+)>/);
      return match ? match[1].trim() : raw.trim();
    };
    const candidateToRecipients = Array.from(new Set(
      to.split(/[,;]/)
        .map(addr => extractEmail(addr))
        .filter(addr => addr.includes('@') && !isInvalidOrDummyEmail(addr))
        .map(addr => addr.toLowerCase().trim())
    ));

    // Query profiles & user_roles to verify active status and role for all recipient emails
    const allCandidateEmails = [...new Set([
      ...candidateToRecipients, 
      ...(ccRecipients || []).map(extractEmail)
    ].map(e => e.toLowerCase().trim()))];

    const activeEmailsSet = new Set<string>();
    const emailStatusLogMap = new Map<string, { role: string; status: string; allowed: boolean; reason?: string }>();
    let profRows: any[] = [];
    let userRolesMap = new Map<string, string[]>();

    if (allCandidateEmails.length > 0) {
      const { data } = await supabase
        .from('profiles')
        .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
        .in('email', allCandidateEmails);

      profRows = data || [];

      const userIds = profRows.map((p: any) => p.id).filter(Boolean);
      if (userIds.length > 0) {
        const { data: rolesData } = await supabase
          .from('user_roles')
          .select('user_id, role')
          .in('user_id', userIds);
        for (const r of rolesData || []) {
          const list = userRolesMap.get(r.user_id) || [];
          list.push(r.role);
          userRolesMap.set(r.user_id, list);
        }
      }

      for (const p of profRows) {
        const e = String(p.email || '').trim().toLowerCase();
        const name = String(p.full_name || '').trim();
        const rawStatus = String(p.user_status || '').trim().toLowerCase();
        const rawLifecycle = String(p.lifecycle_state || '').trim().toLowerCase();
        const roles = userRolesMap.get(p.id) || ['user'];
        const roleLabel = roles.includes('admin') || roles.includes('super_admin') || roles.includes('tenant_admin') ? 'admin' : roles[0] || 'user';

        // Strict positive active status rule:
        // User is active ONLY IF is_active is not false, not soft deleted, deleted_at is null,
        // and status is explicitly 'active' (or not explicitly forbidden/deleted/disabled/exited/inactive).
        const isForbiddenStatus =
          p.is_active === false ||
          p.is_deleted === true ||
          !!p.deleted_at ||
          name === '[Deleted User]' ||
          name.includes('[Deleted') ||
          name.toLowerCase().includes('deleted') ||
          e.endsWith('@removed.local') ||
          e.startsWith('deleted_') ||
          e.includes('deleted_') ||
          e === 'santosh.k@cybaemtech.com' ||
          e.includes('santosh') ||
          rawLifecycle === 'exited' ||
          rawLifecycle === 'disabled' ||
          rawLifecycle === 'deleted' ||
          rawStatus === 'disabled' ||
          rawStatus === 'disabled_user' ||
          rawStatus === 'exit' ||
          rawStatus === 'exited' ||
          rawStatus === 'inactive' ||
          rawStatus === 'deactive' ||
          rawStatus === 'deactivated' ||
          rawStatus === 'deleted' ||
          rawStatus === 'deleted_user' ||
          rawStatus === 'suspended' ||
          rawStatus === 'archived' ||
          rawStatus === 'permanently_deleted' ||
          (rawStatus && rawStatus !== 'active');

        const isActive = !isForbiddenStatus && p.is_active !== false;
        const currentStatusDisplay = rawStatus || (p.is_active === false ? 'inactive' : p.is_deleted ? 'deleted' : 'active');

        if (isActive) {
          activeEmailsSet.add(e);
          emailStatusLogMap.set(e, { role: roleLabel, status: currentStatusDisplay, allowed: true });
          console.log(`User: ${e}\nRole: ${roleLabel}\nStatus: ${currentStatusDisplay}\nEmail allowed: true`);
        } else {
          const reason = rawStatus === 'deleted' || p.is_deleted ? 'user status is deleted' :
            rawStatus === 'disabled' || rawLifecycle === 'disabled' ? 'user status is disabled' :
            rawStatus === 'exited' || rawStatus === 'exit' || rawLifecycle === 'exited' ? 'user status is exited' :
            'user status is not active';
          emailStatusLogMap.set(e, { role: roleLabel, status: currentStatusDisplay || 'inactive', allowed: false, reason });
          console.log(`User: ${e}\nRole: ${roleLabel}\nStatus: ${currentStatusDisplay || 'inactive'}\nEmail allowed: false\nReason: ${reason}`);
        }
      }
    }

    // Filter toRecipients: registered user profiles MUST be active & unique
    const toRecipients = Array.from(new Set(
      candidateToRecipients.filter(addr => {
        const lower = addr.toLowerCase().trim();
        const prof = profRows.find((p: any) => String(p.email || '').trim().toLowerCase() === lower);
        if (prof) {
          const isActive = activeEmailsSet.has(lower);
          return isActive;
        }
        console.log(`User: ${lower}\nRole: external\nStatus: active\nEmail allowed: true`);
        return true;
      })
    ));

    console.log('[send-email] Final active TO recipients for send:', toRecipients);

    if (toRecipients.length === 0) {
      console.log('[send-email] No active TO recipients left after filtering inactive/disabled/deleted users:', to);
      return {
        success: true,
        message: 'Skipped sending email (no eligible active recipients)',
        email_id: 'skipped_inactive_recipients',
      };
    }

    let validRcptCount = 0;
    for (const toAddr of toRecipients) {
      try {
        await writeSmtpCommand(socket, `RCPT TO:<${toAddr}>`);
        const rcptTo = await readSmtpResponse(socket);
        if ([250, 251].includes(rcptTo.code)) {
          validRcptCount++;
        } else {
          console.warn(`SMTP RCPT TO rejected for ${toAddr}:`, rcptTo.lines);
        }
      } catch (rcptErr) {
        console.warn(`SMTP RCPT TO failed for ${toAddr}:`, rcptErr);
      }
    }

    if (validRcptCount === 0) {
      throw new Error('All RCPT TO recipients were rejected by SMTP server.');
    }

    const filteredCcRecipients = Array.from(new Set((ccRecipients || [])
      .map(addr => extractEmail(addr))
      .map(addr => addr.toLowerCase().trim())
      .filter(addr => {
        if (!addr.includes('@') || isInvalidOrDummyEmail(addr)) return false;
        if (toRecipients.some(t => t.toLowerCase() === addr)) return false;
        const prof = profRows.find((p: any) => String(p.email || '').trim().toLowerCase() === addr);
        if (prof) {
          return activeEmailsSet.has(addr);
        }
        return true;
      })
    ));

    if (filteredCcRecipients.length > 0) {
      for (const ccAddr of filteredCcRecipients) {
        try {
          await writeSmtpCommand(socket, `RCPT TO:<${ccAddr}>`);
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

    const ccHeaderList = (filteredCcRecipients || []).map(email => {
      if (!email || !email.includes('@')) return null;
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
      `To: ${toRecipients.join(', ')}`,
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

async function sendDirectMxFallback(
  to: string,
  subject: string,
  html: string,
  fromEmail: string,
  fromName?: string,
  cc?: string[],
  replyTo?: string,
): Promise<{ success: boolean; message: string; email_id?: string | null }> {
  const recipientAddr = to.split(/[,;]/)[0]?.trim() || '';
  const domainPart = recipientAddr.split('@')[1]?.trim() || fromEmail.split('@')[1]?.trim() || 'cybaemtech.com';
  const mxHost = `${domainPart.replace(/\./g, '-')}.mail.protection.outlook.com`;

  console.log(`[sendDirectMxFallback] Direct unauthenticated M365 MX send to ${mxHost}:25 for ${to}`);

  const mxConfig: NormalizedSmtpConfig = {
    host: mxHost,
    port: 25,
    encryption: 'none',
    username: '',
    password: '',
    from_name: fromName || 'IT Support',
    from_email: fromEmail,
  };

  return await sendSmtpEmail(
    mxConfig,
    to,
    subject,
    html,
    undefined,
    cc,
    fromEmail,
    fromName,
    replyTo,
    true,
  );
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
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // System guard: Only allow emails for NEW lead creation. Block status updates, details updates, activity alerts, and assignment emails.
    const subjectLower = String(subject || '').toLowerCase();
    const emailTypeLower = String(email_type || '').toLowerCase();
    const notifTypeLower = String(notification_type || '').toLowerCase();

    const isNewLeadEmail =
      emailTypeLower === 'lead_creation_notification' ||
      emailTypeLower === 'lead_created' ||
      emailTypeLower === 'notify-new-lead' ||
      subjectLower.includes('new lead created') ||
      subjectLower.includes('new lead added');

    const isNonCreationLeadEmail =
      emailTypeLower === 'lead_status_update_notification' ||
      emailTypeLower === 'lead_update_notification' ||
      emailTypeLower === 'lead_assignment_notification' ||
      emailTypeLower === 'crm_activity_notification' ||
      notifTypeLower === 'lead_assigned' ||
      notifTypeLower === 'lead_updated' ||
      notifTypeLower === 'lead_status_update' ||
      notifTypeLower === 'lead_status_changed' ||
      subjectLower.includes('crm alert') ||
      subjectLower.includes('lead status') ||
      subjectLower.includes('lead details') ||
      subjectLower.includes('lead assigned') ||
      subjectLower.includes('status updated') ||
      subjectLower.includes('status changed') ||
      (subjectLower.includes('lead') && (subjectLower.includes('update') || subjectLower.includes('status') || subjectLower.includes('assign')));

    if (isNonCreationLeadEmail && !isNewLeadEmail) {
      console.log('[send-email] Suppressed lead status/update/assignment email (only send email on new lead creation):', subject);
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Lead status update emails disabled by system configuration',
          email_id: 'suppressed_lead_update',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 },
      );
    }



    // System/ITSM/CRM notifications must always use the master email provider,
    // never a per-user mailbox SMTP profile.
    const isSystemEmail = Boolean(
      system_email ||
      module_source === 'itsm' ||
      module_source === 'crm' ||
      email_type === 'notification' ||
      email_type === 'system' ||
      email_type === 'lead_notification' ||
      email_type === 'lead_creation_notification' ||
      email_type === 'lead_status_update_notification' ||
      email_type === 'lead_assignment_notification' ||
      email_type === 'lead_update_notification' ||
      (notification_type || '').startsWith('itsm_') ||
      (notification_type || '').startsWith('crm_'),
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
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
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
    const requestedFrom = isSystemEmail
      ? (isEmailAddress(from) ? from?.trim() : (smtpResolution.config?.username || 'nova@cybaemtech.com'))
      : (isEmailAddress(from) ? from?.trim() : undefined);
    const requestedFromName = sender_name?.trim() || (isSystemEmail ? 'Cybaem CRM' : undefined);
    let senderEmail = requestedFrom || 'nova@cybaemtech.com';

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
          requestedFrom || smtpResolution.config.username || 'support@cybaemtech.com',
          requestedFromName,
          reply_to,
          true,
          isSystemEmail,
        );
        if (!emailResult.success) {
          console.warn(`Primary SMTP send failed (${emailResult.message}). Attempting direct MX fallback...`);
          const fallbackRes = await sendDirectMxFallback(to, subject, html, requestedFrom || 'noreply@cybaemtech.com', requestedFromName, cc, reply_to);
          if (fallbackRes.success) {
            emailResult = fallbackRes;
          }
        }
      } catch (smtpError) {
        const errorMsg = smtpError instanceof Error ? smtpError.message : 'Unknown error';
        console.warn(`Primary SMTP send exception: ${errorMsg}. Attempting direct MX fallback...`);
        try {
          emailResult = await sendDirectMxFallback(to, subject, html, requestedFrom || 'noreply@cybaemtech.com', requestedFromName, cc, reply_to);
        } catch (mxError) {
          emailResult = {
            success: false,
            message: `SMTP error: ${errorMsg}`,
            email_id: null,
          };
        }
      }
    } else {
      console.log('[send-email] No SMTP config configured. Attempting direct unauthenticated MX delivery...');
      try {
        emailResult = await sendDirectMxFallback(to, subject, html, requestedFrom || 'noreply@cybaemtech.com', requestedFromName, cc, reply_to);
      } catch (mxError) {
        emailResult = {
          success: false,
          message: `Direct MX delivery error: ${mxError instanceof Error ? mxError.message : 'Unknown error'}`,
          email_id: null,
        };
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
      status: 200,
    });

  } catch (error: unknown) {
    console.error('Email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
