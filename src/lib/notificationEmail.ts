import { supabase } from '@/integrations/supabase/client';

/**
 * Fire-and-forget notification email via the send-notification-email edge function.
 * This is a non-blocking call - failures are silently logged.
 */
export const fireNotificationEmail = async (payload: {
  event_type: string;
  user_id?: string;
  user_email: string;
  user_name?: string;
  title: string;
  message: string;
  module: string;
  entity_id?: string;
  entity_type?: string;
  details?: Record<string, string>;
  priority?: string;
}) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    let senderName = payload.user_name || 'IT Support';
    if (user?.id) {
      const { data: prof } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
      if (prof?.full_name && !prof.full_name.toLowerCase().includes('sujay')) {
        senderName = prof.full_name;
      }
    }

    const ccList = ['support@cybaemtech.com'];
    const toEmail = payload.user_email;

    supabase.functions.invoke('send-email', {
      body: {
        to: toEmail,
        cc: ccList,
        from: 'support@cybaemtech.com',
        sender_name: senderName,
        allow_alias_from: true,
        system_email: true,
        subject: `[Nova ITSM] ${payload.title}`,
        html: `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:20px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);border-top:5px solid #7c3aed;">
    <div style="background:#7c3aed;padding:20px 24px;color:#fff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nova ITSM Support</p>
      <h2 style="margin:6px 0 0;font-size:20px;">${payload.title}</h2>
    </div>
    <div style="padding:24px;">
      <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 16px;">${payload.message}</p>
      <div style="padding:12px 16px;background:#f1f5f9;border-radius:8px;font-size:13px;color:#475569;margin-top:16px;">
        <strong>Assigned / Action by:</strong> ${senderName} &nbsp;|&nbsp; <strong>Support Desk:</strong> support@cybaemtech.com
      </div>
    </div>
  </div>
</body>
</html>`,
        email_type: 'notification',
        notification_type: payload.event_type,
        module_source: payload.module,
      },
    }).catch((err) => {
      console.error('Notification email fire-and-forget failed:', err);
    });
  } catch (err) {
    console.error('fireNotificationEmail error:', err);
  }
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
