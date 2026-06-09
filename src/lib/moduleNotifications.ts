import { supabase } from '@/integrations/supabase/client';
import { fireNotificationEmail } from '@/lib/notificationEmail';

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

      // If admin has explicitly disabled email for this event, skip
      if (adminSetting && adminSetting.email_enabled === false) {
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

    const sentEmails = new Set<string>();

    if (userIds.size > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', [...userIds]);

      (profiles || []).forEach(profile => {
        if (profile.email) {
          const lower = profile.email.toLowerCase();
          if (sentEmails.has(lower)) return;
          sentEmails.add(lower);
          fireNotificationEmail({
            event_type: params.eventType,
            user_id: profile.id,
            user_email: profile.email,
            user_name: profile.full_name || undefined,
            title: params.title,
            message: params.message,
            module: params.module,
            entity_id: params.entityId,
            entity_type: params.entityType,
          });
        }
      });
    }

    // Fire to arbitrary additional email addresses (no profile required)
    (params.additionalEmails || []).forEach(rawEmail => {
      if (!rawEmail) return;
      const email = String(rawEmail).trim();
      if (!email || !email.includes('@')) return;
      const lower = email.toLowerCase();
      if (sentEmails.has(lower)) return;
      sentEmails.add(lower);
      fireNotificationEmail({
        event_type: params.eventType,
        user_id: '' as any, // sentinel: edge function treats missing user_id as external recipient
        user_email: email,
        title: params.title,
        message: params.message,
        module: params.module,
        entity_id: params.entityId,
        entity_type: params.entityType,
      });
    });
  } catch (err) {
    console.error(`[${params.module}] notification failed:`, err);
  }
};
