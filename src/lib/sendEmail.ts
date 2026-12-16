import { supabase } from '@/integrations/supabase/client';
import { isValidDeliverableEmail } from '@/lib/emailValidation';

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

const recentEmailDispatches = new Map<string, number>();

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
  let email = String(rawEmail).trim().toLowerCase();

  const angleMatch = email.match(/<([^>]+)>/);
  if (angleMatch) {
    email = angleMatch[1].trim().toLowerCase();
  }

  // Explicit blocklist check FIRST
  if (
    email === 'santosh.k@cybaemtech.com' ||
    email.includes('santosh') ||
    email.endsWith('@removed.local') ||
    email.startsWith('deleted_') ||
    email.includes('deleted_')
  ) {
    return true;
  }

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

  return false;
};

export const getEmailErrorMessage = (result?: Partial<SendEmailResult>) => {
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

    // Sanitize to and cc fields to strip out any deleted/non-deliverable email addresses
    let sanitizedTo = payload.to;
    if (sanitizedTo) {
      const toList = sanitizedTo.split(',').map((e) => e.trim()).filter((e) => isValidDeliverableEmail(e));
      sanitizedTo = toList.join(', ');
    }

    let sanitizedCc = payload.cc;
    if (sanitizedCc && Array.isArray(sanitizedCc)) {
      sanitizedCc = sanitizedCc.filter((e) => isValidDeliverableEmail(e));
    }

    if (!sanitizedTo && (!sanitizedCc || sanitizedCc.length === 0)) {
      console.warn('[sendEmail] Aborting sendEmail because all recipient email addresses were invalid or deleted.');
      return {
        success: true,
        message: 'Skipped sending email: recipient email address is invalid or belongs to a deleted user',
      };
    }

    payload = {
      ...payload,
      to: sanitizedTo,
      cc: sanitizedCc,
    };

    // System guard: Only allow emails for NEW lead creation. Block status updates, details updates, activity alerts, and assignment emails across all CRM modules.
    const subjectLower = String(payload.subject || '').toLowerCase();
    const emailTypeLower = String(payload.email_type || '').toLowerCase();
    const notifTypeLower = String(payload.notification_type || '').toLowerCase();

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
      console.log('[sendEmail] Suppressed lead status/update/assignment email (only send email on new lead creation):', payload.subject);
      return {
        success: true,
        message: 'Lead status update emails disabled by system configuration',
        email_id: 'suppressed_lead_update',
      };
    }



    const extractPureEmail = (raw: string): string => {
      const match = raw.match(/<([^>]+)>/);
      return match ? match[1].trim().toLowerCase() : raw.trim().toLowerCase();
    };

    let rawCandidates = (payload.to || '')
      .split(/[,;]/)
      .map((e) => e.trim())
      .filter((e) => e && !isInvalidOrDummyEmail(e));

    let rawCcCandidates = (payload.cc || [])
      .map((e) => e.trim())
      .filter((e) => e && !isInvalidOrDummyEmail(e));

    // 1st Check: Filter out deleted/inactive users from database
    const allEmailsToVerify = Array.from(new Set([
      ...rawCandidates.map(extractPureEmail),
      ...rawCcCandidates.map(extractPureEmail)
    ])).filter((e) => e && e.includes('@'));

    const inactiveEmailSet = new Set<string>();

    if (allEmailsToVerify.length > 0) {
      try {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
          .in('email', allEmailsToVerify);

        for (const p of profiles || []) {
          const emailLower = String(p.email || '').trim().toLowerCase();
          const nameLower = String(p.full_name || '').toLowerCase();
          const userStatusLower = String(p.user_status || '').toLowerCase();
          const lifecycleLower = String(p.lifecycle_state || '').toLowerCase();

          const isDeactivated =
            p.is_active === false ||
            p.is_deleted === true ||
            !!p.deleted_at ||
            nameLower === '[deleted user]' ||
            nameLower.includes('[deleted') ||
            nameLower.includes('deleted') ||
            emailLower.endsWith('@removed.local') ||
            emailLower.startsWith('deleted_') ||
            emailLower.includes('deleted_') ||
            emailLower === 'santosh.k@cybaemtech.com' ||
            emailLower.includes('santosh') ||
            lifecycleLower === 'exited' ||
            lifecycleLower === 'disabled' ||
            lifecycleLower === 'deleted' ||
            userStatusLower === 'disabled' ||
            userStatusLower === 'disabled_user' ||
            userStatusLower === 'exit' ||
            userStatusLower === 'exited' ||
            userStatusLower === 'inactive' ||
            userStatusLower === 'deactive' ||
            userStatusLower === 'deactivated' ||
            userStatusLower === 'deleted' ||
            userStatusLower === 'deleted_user' ||
            userStatusLower === 'suspended' ||
            userStatusLower === 'archived' ||
            userStatusLower.includes('delete') ||
            userStatusLower === 'permanently_deleted' ||
            (userStatusLower && userStatusLower !== 'active');

          if (isDeactivated) {
            console.log(`[sendEmail] Deleted/inactive user blocked from email: ${emailLower}`);
            inactiveEmailSet.add(emailLower);
          }
        }
      } catch (err) {
        console.warn('[sendEmail] Profile active status check warning:', err);
      }
    }

    // External public webmail domain filter for CRM internal notifications
    const isCrmNotification = payload.module_source === 'crm' || payload.email_type?.includes('lead') || payload.email_type?.includes('prospect');

    const filterExternalPublicDomains = (items: string[]) => {
      if (!isCrmNotification) return items;
      const externalWebmailDomains = [
        'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com',
        'aol.com', 'mail.com', 'protonmail.com', 'zoho.com', 'yandex.com',
        'live.com', 'msn.com', 'gmx.com'
      ];
      return items.filter((item) => {
        const pure = extractPureEmail(item);
        const domain = pure.split('@')[1] || '';
        const isExternal = externalWebmailDomains.includes(domain);
        if (isExternal) {
          console.log(`[sendEmail] External webmail domain (${pure}) excluded from CRM internal notification email.`);
        }
        return !isExternal;
      });
    };

    // Filter out inactive / deleted users and external public webmails (for CRM notifications)
    const activeCandidates = filterExternalPublicDomains(rawCandidates.filter((e) => !inactiveEmailSet.has(extractPureEmail(e))));
    const activeCcCandidates = filterExternalPublicDomains(rawCcCandidates.filter((e) => !inactiveEmailSet.has(extractPureEmail(e))));

    // Strict Email Address Deduplication
    const seenToEmails = new Set<string>();
    const toList: string[] = [];

    for (const item of activeCandidates) {
      const pure = extractPureEmail(item);
      if (pure && !seenToEmails.has(pure)) {
        seenToEmails.add(pure);
        toList.push(item);
      }
    }

    const seenCcEmails = new Set<string>();
    const ccList: string[] = [];

    for (const item of activeCcCandidates) {
      const pure = extractPureEmail(item);
      if (pure && !seenToEmails.has(pure) && !seenCcEmails.has(pure)) {
        seenCcEmails.add(pure);
        ccList.push(item);
      }
    }

    if (toList.length === 0 && ccList.length > 0) {
      // Promote valid CC to TO if primary TO was empty / inactive
      toList.push(...ccList.splice(0));
    }

    if (toList.length === 0) {
      return {
        success: true,
        message: 'Skipped sending email (all recipients are inactive, deleted, or dummy addresses)',
        email_id: 'skipped_no_active_recipients',
      };
    }

    const cleanedPayload: SendEmailPayload = {
      ...payload,
      to: toList.join(', '),
      cc: ccList.length > 0 ? ccList : undefined,
    };

    // Duplicate email dispatch suppression (prevents sending identical email twice within 10 seconds)
    const dedupeKey = `${cleanedPayload.to}_${cleanedPayload.subject || ''}_${cleanedPayload.module_source || ''}_${cleanedPayload.notification_type || ''}_${cleanedPayload.lead_id || ''}`;
    const now = Date.now();
    const lastSentTime = recentEmailDispatches.get(dedupeKey) || 0;

    if (now - lastSentTime < 10000) {
      console.warn(`[sendEmail] Duplicate email dispatch suppressed (already sent within 10s) for key: ${dedupeKey}`);
      return {
        success: true,
        message: 'Duplicate email dispatch suppressed (already sent within 10s)',
        email_id: 'skipped_duplicate_dispatch',
      };
    }

    recentEmailDispatches.set(dedupeKey, now);

    // Ensure all CRM & ITSM emails are sent strictly from nova@cybaemtech.com
    // with display name "Cybaem Tech Pvt. Ltd." (not personal user names).
    if (cleanedPayload.from && cleanedPayload.from !== 'nova@cybaemtech.com') {
      if (!cleanedPayload.reply_to && cleanedPayload.from.includes('@')) {
        cleanedPayload.reply_to = cleanedPayload.from;
      }
    }
    cleanedPayload.from = 'nova@cybaemtech.com';
    cleanedPayload.sender_name = 'Cybaem Tech Pvt. Ltd.';

    let activeSmtpConfig = cleanedPayload.smtp_config
      ? normalizeSmtpConfig(cleanedPayload.smtp_config)
      : undefined;

    const novaMasterConfig = {
      host: 'smtp.office365.com',
      port: 587,
      encryption: 'tls',
      username: 'nova@cybaemtech.com',
      password: 'Cybaem#9339',
      from_name: 'Cybaem Tech Pvt. Ltd.',
      from_email: 'nova@cybaemtech.com',
    };

    if (!activeSmtpConfig) {
      try {
        const { data: rows } = await supabase
          .from('integration_settings')
          .select('*')
          .or('integration_name.eq.smtp_itsm,integration_name.eq.smtp')
          .order('is_enabled', { ascending: false });

        const validRows = (rows || []).filter(
          (r: any) => r.is_enabled !== false && r.smtp_username && r.smtp_password_encrypted
        );

        const isItsm = payload.module_source === 'itsm' || payload.email_type?.includes('itsm');
        const activeRow =
          (isItsm
            ? validRows.find((r: any) => r.integration_name === 'smtp_itsm')
            : validRows.find((r: any) => r.integration_name === 'smtp')) || validRows[0];

        if (activeRow) {
          activeSmtpConfig = normalizeSmtpConfig({
            host: activeRow.smtp_host || novaMasterConfig.host,
            port: activeRow.smtp_port || novaMasterConfig.port,
            encryption: activeRow.smtp_encryption || novaMasterConfig.encryption,
            username: activeRow.smtp_username || novaMasterConfig.username,
            password: activeRow.smtp_password_encrypted || novaMasterConfig.password,
            from_name: 'Cybaem Tech Pvt. Ltd.',
            from_email: 'nova@cybaemtech.com',
          });
        } else {
          activeSmtpConfig = normalizeSmtpConfig(novaMasterConfig);
        }
      } catch (err) {
        console.warn('[sendEmail] Using fallback nova@cybaemtech.com SMTP config:', err);
        activeSmtpConfig = normalizeSmtpConfig(novaMasterConfig);
      }
    }

    const requestBody = {
      ...cleanedPayload,
      smtp_config: activeSmtpConfig,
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