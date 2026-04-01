import { supabase } from '@/integrations/supabase/client';
import { fireNotificationEmail } from '@/lib/notificationEmail';

/**
 * Notify users by role. Fetches user_ids with given roles and sends email notifications.
 * Also notifies specific user IDs if provided (e.g., creator, assignee).
 */
export const notifyByRoles = async (params: {
  roles: string[];
  additionalUserIds?: (string | null | undefined)[];
  eventType: string;
  title: string;
  message: string;
  module: string;
  entityId?: string;
  entityType?: string;
}) => {
  try {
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

    if (userIds.size === 0) return;

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .in('id', [...userIds]);

    (profiles || []).forEach(profile => {
      if (profile.email) {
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
  } catch (err) {
    console.error(`[${params.module}] notification failed:`, err);
  }
};
