import { supabase } from '@/integrations/supabase/client';
import { isValidDeliverableEmail } from '@/lib/emailValidation';

export interface ModuleNotificationEmail {
  user_email: string;
  title: string;
  message: string;
  module: string;
  entityId?: string;
}

/** Check if an email address is invalid, dummy, or non-routable */
function isInvalidOrDummyEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return true;
  const e = email.trim().toLowerCase();
  return (
    e.endsWith('@contact.local') ||
    e.endsWith('@company.local') ||
    e.endsWith('@removed.local') ||
    e.endsWith('.local') ||
    e.includes('test@') ||
    e.includes('example.com') ||
    !e.includes('@')
  );
}

/**
 * Sends module notification emails via send-email edge function.
 */
export async function sendModuleNotificationEmail(payload: ModuleNotificationEmail) {
  try {
    const mod = String(payload.module || '').toLowerCase().trim();
    const title = String(payload.title || '').toLowerCase().trim();

    // Lead and prospect events are handled exclusively by crmNotify ([Cybaem CRM]).
    // Suppress Nova ITSM support emails completely for CRM lead/prospect actions.
    if (
      mod === 'leads' ||
      mod === 'prospects' ||
      mod === 'crm' ||
      title.includes('lead') ||
      title.includes('prospect')
    ) {
      console.log(`[notificationEmail] Suppressed ITSM support email for CRM lead/prospect event: ${payload.title}`);
      return;
    }

    const toEmail = payload.user_email;
    if (!isValidDeliverableEmail(toEmail)) {
      console.warn('[notificationEmail] Skipping email for deleted/non-deliverable email:', toEmail);
      return;
    }

    const senderName = 'Cybaem Tech Pvt. Ltd.';
    const senderEmail = 'nova@cybaemtech.com';
    const ccList: string[] = [];

    // Filter out invalid, test, and non-routable emails from comma-separated list
    const filteredEmails = toEmail.split(',').map(e => e.trim()).filter(e => !isInvalidOrDummyEmail(e));
    if (filteredEmails.length === 0) {
      console.log(`[notificationEmail] All recipient emails are test/dummy/invalid, skipping: ${toEmail}`);
      return;
    }
    const finalToEmail = filteredEmails.join(', ');

    await supabase.functions.invoke('send-email', {
      body: {
        to: finalToEmail,
        cc: ccList,
        sender_name: senderName,
        from: senderEmail,
        reply_to: senderEmail,
        system_email: true,
        subject: `[Cybaem System] ${payload.title}`,

        html: `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:20px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);border-top:5px solid #4f46e5;">
    <div style="background:#4f46e5;padding:20px 24px;color:#fff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Cybaem System Notification</p>
      <h2 style="margin:6px 0 0;font-size:20px;">${payload.title}</h2>
    </div>
    <div style="padding:24px;">
      <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 16px;">${payload.message}</p>
      <div style="padding:12px 16px;background:#f1f5f9;border-radius:8px;font-size:13px;color:#475569;margin-top:16px;">
        <strong>Action by:</strong> ${senderName}
      </div>
    </div>
  </div>
</body>
</html>`,
      },
    });
  } catch (error) {
    console.error('Error sending module notification email:', error);
  }
}

export const fireNotificationEmail = async (payload: {
  event_type?: string;
  eventType?: string;
  user_email: string;
  title: string;
  message: string;
  module: string;
  entity_id?: string;
  entityId?: string;
  entity_type?: string;
  entityType?: string;
  user_id?: string;
  user_name?: string;
  details?: Record<string, unknown>;
  [key: string]: unknown;
}) => {
  const mod = String(payload.module || '').toLowerCase().trim();
  const title = String(payload.title || '').toLowerCase().trim();
  if (
    mod === 'leads' ||
    mod === 'prospects' ||
    mod === 'crm' ||
    title.includes('lead') ||
    title.includes('prospect')
  ) {
    console.log(`[fireNotificationEmail] Suppressed ITSM email for CRM lead/prospect event: ${payload.title}`);
    return;
  }
  return sendModuleNotificationEmail({
    user_email: payload.user_email,
    title: payload.title,
    message: payload.message,
    module: payload.module,
    entityId: payload.entity_id || payload.entityId,
  });
};

/**
 * Send welcome email to a single user
 */
export const sendWelcomeEmail = (payload: {
  user_email: string;
  user_name?: string;
}) => {
  return supabase.functions.invoke('send-welcome-email', {
    body: {
      action: 'send_single',
      user_email: payload.user_email,
      user_name: payload.user_name,
    },
  });
};

/**
 * Send welcome emails to all users in a tenant
 */
export const sendWelcomeEmailToAll = (tenantId: string) => {
  return supabase.functions.invoke('send-welcome-email', {
    body: {
      action: 'send_all',
      tenant_id: tenantId,
    },
  });
};
