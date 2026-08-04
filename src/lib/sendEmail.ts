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

const getEmailErrorMessage = (result?: Partial<SendEmailResult>) => {
  return result?.message || result?.error || 'Email request failed';
};

export const sendEmail = async (payload: SendEmailPayload): Promise<SendEmailResult> => {
  const requestBody = payload.smtp_config
    ? { ...payload, smtp_config: normalizeSmtpConfig(payload.smtp_config) }
    : payload;

  const { data, error } = await supabase.functions.invoke('send-email', {
    body: requestBody,
  });

  if (error) throw new Error(error.message || 'Email request failed');

  const result = (data || {}) as SendEmailResult;
  if (!result.success) {
    throw new Error(getEmailErrorMessage(result));
  }

  return result;
};

export const verifySmtpConnection = async (
  smtpConfig: Partial<EmailSmtpConfig>,
): Promise<SendEmailResult> => {
  return sendEmail({
    action: 'verify_smtp',
    smtp_config: smtpConfig,
  });
};