import { supabase } from '@/integrations/supabase/client';

export interface EmailAttachment {
  filename: string;
  content: string;
}

export interface EmailSmtpConfig {
  host: string;
  port: number;
  encryption: 'ssl' | 'tls' | 'none';
  username?: string;
  password?: string;
  from_name?: string;
  from_email: string;
}

export interface SendEmailPayload {
  action?: 'verify_smtp';
  to?: string;
  cc?: string[];
  subject?: string;
  html?: string;
  from?: string;
  reply_to?: string;
  allow_alias_from?: boolean;
  closure_id?: string;
  lead_id?: string;
  prospect_id?: string;
  email_type?: string;
  notification_type?: string;
  module_source?: string;
  sender_name?: string;
  attachments?: EmailAttachment[];
  test_mode?: boolean;
  smtp_config?: Partial<EmailSmtpConfig>;
  user_email_config_id?: string;
}

export interface SendEmailResult {
  success: boolean;
  message?: string;
  error?: string;
  email_id?: string | null;
  demo?: boolean;
  source?: string;
  verification?: {
    host: string;
    port: number;
    secure: boolean;
    authenticated: boolean;
    encryption: EmailSmtpConfig['encryption'];
    encryption_label: string;
  };
}

const normalizeEncryption = (
  value?: string,
  port?: number,
): EmailSmtpConfig['encryption'] => {
  const normalized = value?.toLowerCase();
  const parsedPort = Number(port);

  if (normalized === 'none') return 'none';
  if (parsedPort === 465) return 'ssl';
  if (parsedPort === 587 && normalized === 'ssl') return 'tls';
  if (normalized === 'ssl') return 'ssl';
  if (normalized === 'tls') return 'tls';
  return 'tls';
};

export const normalizeSmtpConfig = (
  smtpConfig?: Partial<EmailSmtpConfig>,
): EmailSmtpConfig | undefined => {
  if (!smtpConfig?.host) return undefined;

  const parsedPort = Number(smtpConfig.port);
  const encryption = normalizeEncryption(smtpConfig.encryption, parsedPort);
  const fallbackPort = encryption === 'ssl' ? 465 : 587;

  return {
    host: smtpConfig.host.trim(),
    port: Number(smtpConfig.port) || fallbackPort,
    encryption,
    username: smtpConfig.username?.trim() || undefined,
    password: smtpConfig.password || undefined,
    from_name: smtpConfig.from_name?.trim() || 'CRM System',
    from_email: smtpConfig.from_email?.trim() || '',
  };
};

export const isInvalidOrDummyEmail = (rawEmail?: string | null): boolean => {
  if (!rawEmail) return true;
  const email = String(rawEmail).trim().toLowerCase();

  if (!email.includes('@')) return true;
  const parts = email.split('@');
  if (parts.length !== 2) return true;

  const [user, domain] = parts;
  if (!user || !domain) return true;

  // Domain must contain a dot (TLD)
  if (!domain.includes('.')) return true;

  // Non-routable or test domain TLDs / suffixes
  const nonRoutableSuffixes = [
    '.local',
    '.internal',
    '.lan',
    '.corp',
    '.home',
    '.localdomain',
    '.intranet',
    '.private',
    '.test',
    '.example',
    '.invalid',
    '.localhost',
    '.domain',
  ];
  if (nonRoutableSuffixes.some((suffix) => domain.endsWith(suffix))) return true;

  // Known test/dummy domains
  const dummyDomains = [
    'example.com',
    'example.org',
    'example.net',
    'test.com',
    'test.org',
    'test.net',
    'company.local',
    'domain.com',
  ];
  if (dummyDomains.includes(domain)) return true;

  // Known dummy usernames or patterns
  if (['test', 'dummy', 'fake', 'sample', 'temp', 'testing', 'user', 'guest', 'demo'].includes(user)) {
    return true;
  }

  if (/^test[\d._-]*$/i.test(user) || /^testuser[\d._-]*$/i.test(user) || /^dummy[\d._-]*$/i.test(user)) {
    return true;
  }

  if (user.startsWith('test') && ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(domain)) {
    return true;
  }

  return false;
};

const getEmailErrorMessage = (result?: Partial<SendEmailResult>) => {
  return result?.message || result?.error || 'Email request failed';
};

export const sendEmail = async (payload: SendEmailPayload): Promise<SendEmailResult> => {
  try {
    if (payload.action === 'verify_smtp') {
      const requestBody = payload.smtp_config
        ? { ...payload, smtp_config: normalizeSmtpConfig(payload.smtp_config) }
        : payload;
      const { data, error } = await supabase.functions.invoke('send-email', { body: requestBody });
      if (error) return { success: false, message: error.message || 'Verification failed' };
      return (data || { success: true }) as SendEmailResult;
    }

    // Filter TO recipients to remove invalid/dummy/non-routable emails
    const toList = (payload.to || '')
      .split(/[,;]/)
      .map((e) => e.trim())
      .filter((e) => e && !isInvalidOrDummyEmail(e));

    const ccList = (payload.cc || [])
      .map((e) => e.trim())
      .filter((e) => e && !isInvalidOrDummyEmail(e));

    if (toList.length === 0) {
      return {
        success: true,
        message: 'Skipped sending email (no valid recipients)',
        email_id: 'skipped_no_recipients',
      };
    }

    const defaultSmtpConfig: EmailSmtpConfig = {
      host: 'smtp.office365.com',
      port: 587,
      encryption: 'tls',
      username: 'nova@cybaemtech.com',
      password: 'Cybaem#9339',
      from_name: payload.sender_name || 'Cybaem Tech Support',
      from_email: 'nova@cybaemtech.com',
    };

    const cleanedPayload: SendEmailPayload = {
      ...payload,
      to: toList.join(', '),
      cc: ccList.length > 0 ? ccList : undefined,
    };

    const requestBody = {
      ...cleanedPayload,
      smtp_config: cleanedPayload.smtp_config
        ? normalizeSmtpConfig(cleanedPayload.smtp_config)
        : defaultSmtpConfig,
    };

    const { data, error } = await supabase.functions.invoke('send-email', {
      body: requestBody,
    });

    if (error) {
      console.warn('[sendEmail] Edge function warning:', error.message);
      return { success: false, message: error.message };
    }

    return (data || { success: true }) as SendEmailResult;
  } catch (err: any) {
    console.warn('[sendEmail] Non-blocking email dispatch warning:', err?.message || err);
    return { success: false, message: err?.message || String(err) };
  }
};

export const verifySmtpConnection = async (
  smtpConfig: Partial<EmailSmtpConfig>,
): Promise<SendEmailResult> => {
  return sendEmail({
    action: 'verify_smtp',
    smtp_config: smtpConfig,
  });
};