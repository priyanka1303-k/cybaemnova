import { supabase } from '@/integrations/supabase/client';
import { fireNotificationEmail } from '@/lib/notificationEmail';
import { isInvalidOrDummyEmail } from '@/lib/sendEmail';

/**
 * Notify users by role. Checks admin-level notification settings first,
 * then fetches user_ids with given roles and sends email notifications.
 * Also notifies specific user IDs if provided (e.g., creator, assignee).
 */
export const notifyByRoles = async (params: {
  roles: string[];
  additionalUserIds?: (string | null | undefined)[];
  additionalEmails?: (string | null | undefined)[];
  eventType: string;
  title: string;
  message: string;
  module: string;
  entityId?: string;
  entityType?: string;
  tenantId?: string;
}) => {
  try {
    // Check admin-level notification settings for this event type
    if (params.tenantId) {
      const { data: adminSetting } = await supabase
        .from('crm_notification_settings')
        .select('email_enabled, notify_roles, notify_all_users')
        .eq('tenant_id', params.tenantId)
        .eq('event_type', params.eventType)
        .maybeSingle();

      // Only skip role-based lookup if explicitly disabled AND no direct recipients were specified
      const hasDirectRecipients = (params.additionalUserIds || []).some(Boolean) || (params.additionalEmails || []).some(Boolean);
      if (adminSetting && adminSetting.email_enabled === false && !hasDirectRecipients) {
        console.log(`[${params.module}] Email disabled by admin for ${params.eventType}`);
        return;
      }

      // If admin has configured specific roles, use those instead
      if (adminSetting?.notify_roles && (adminSetting.notify_roles as string[]).length > 0) {
        params.roles = adminSetting.notify_roles as string[];
      }
    }

    const userIds = new Set<string>();

    // Add specific users
    (params.additionalUserIds || []).forEach(id => {
      if (id) userIds.add(id);
    });

    // Fetch users by roles
    if (params.roles.length > 0) {
      const { data: roleUsers } = await supabase
        .from('user_roles')
        .select('user_id')
        .in('role', params.roles as any);
      (roleUsers || []).forEach(r => userIds.add(r.user_id));
    }

    const recipientEmails: string[] = [];

    if (userIds.size > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', [...userIds]);

      (profiles || []).forEach(profile => {
        if (profile.email && !isInvalidOrDummyEmail(profile.email)) {
          const lower = profile.email.toLowerCase();
          if (!recipientEmails.some(e => e.toLowerCase() === lower)) {
            recipientEmails.push(profile.email);
          }
        }
      });
    }

    // Add arbitrary additional email addresses
    (params.additionalEmails || []).forEach(rawEmail => {
      if (!rawEmail) return;
      const email = String(rawEmail).trim();
      if (!email || isInvalidOrDummyEmail(email)) return;
      const lower = email.toLowerCase();
      if (!recipientEmails.some(e => e.toLowerCase() === lower)) {
        recipientEmails.push(email);
      }
    });

    if (recipientEmails.length > 0) {
      // Send a single combined notification email where TO contains all assignees
      // and CC contains support@cybaemtech.com
      fireNotificationEmail({
        event_type: params.eventType,
        user_email: recipientEmails.join(', '),
        title: params.title,
        message: params.message,
        module: params.module,
        entity_id: params.entityId,
        entity_type: params.entityType,
      });
    }
  } catch (err) {
    console.error(`[${params.module}] notification failed:`, err);
  }
};
