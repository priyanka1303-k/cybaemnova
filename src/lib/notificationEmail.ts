import { supabase } from '@/integrations/supabase/client';

/**
 * Fire-and-forget notification email via the send-notification-email edge function.
 * This is a non-blocking call - failures are silently logged.
 */
export const fireNotificationEmail = (payload: {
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
  supabase.functions.invoke('send-notification-email', {
    body: payload,
  }).catch((err) => {
    console.error('Notification email fire-and-forget failed:', err);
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
