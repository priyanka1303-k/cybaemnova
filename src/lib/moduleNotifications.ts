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
    // Lead and prospect notification emails are handled exclusively by crmNotify ([Futura-IT CRM]).
    // Skip firing ITSM support emails for lead/prospect events to prevent duplicate emails.
    if (params.module === 'leads' || params.module === 'prospects' || params.module === 'crm') {
      console.log(`[${params.module}] Bypassing ITSM support email for CRM lead/prospect event: ${params.eventType}`);
      return;
    }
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
        .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
        .in('id', [...userIds]);

      (profiles || []).forEach(p => {
        const name = String(p.full_name || '').trim();
        const email = String(p.email || '').trim().toLowerCase();
        const rawUserStatus = String(p.user_status || '').toLowerCase();

        const rawLifecycle = String(p.lifecycle_state || '').trim().toLowerCase();

        const isDeactivated =
          name === '[Deleted User]' ||
          name.includes('[Deleted') ||
          name.toLowerCase().includes('deleted') ||
          email.endsWith('@removed.local') ||
          email.startsWith('deleted_') ||
          email.includes('deleted_') ||
          email === 'santosh.k@futura-it.com' ||
          email.includes('santosh') ||
          p.is_active === false ||
          p.is_deleted === true ||
          !!p.deleted_at ||
          rawLifecycle === 'exited' ||
          rawLifecycle === 'disabled' ||
          rawLifecycle === 'deleted' ||
          rawUserStatus === 'disabled' ||
          rawUserStatus === 'disabled_user' ||
          rawUserStatus === 'exit' ||
          rawUserStatus === 'exited' ||
          rawUserStatus === 'inactive' ||
          rawUserStatus === 'deactive' ||
          rawUserStatus === 'deactivated' ||
          rawUserStatus === 'deleted' ||
          rawUserStatus === 'deleted_user' ||
          rawUserStatus === 'suspended' ||
          rawUserStatus === 'archived' ||
          rawUserStatus.includes('delete') ||
          rawUserStatus === 'permanently_deleted' ||
          (rawUserStatus && rawUserStatus !== 'active');

        // Check if email domain is an external public webmail service (e.g. gmail.com, yahoo.com, outlook.com)
        const domain = email.split('@')[1] || '';
        const isExternalPublicDomain = [
          'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com',
          'aol.com', 'mail.com', 'protonmail.com', 'zoho.com', 'yandex.com',
          'live.com', 'msn.com', 'gmx.com'
        ].includes(domain);

        if (!isDeactivated && p.email && !isInvalidOrDummyEmail(p.email) && !isExternalPublicDomain) {
          if (!recipientEmails.some(e => e.toLowerCase() === email)) {
            recipientEmails.push(p.email.trim());
          }
        }
      });
    }

    // Add arbitrary additional email addresses (excluding external webmail)
    (params.additionalEmails || []).forEach(rawEmail => {
      if (!rawEmail) return;
      const email = String(rawEmail).trim();
      if (!email || isInvalidOrDummyEmail(email)) return;
      const domain = email.split('@')[1]?.toLowerCase() || '';
      const isExternalPublicDomain = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'mail.com', 'protonmail.com', 'zoho.com', 'yandex.com', 'live.com', 'msn.com', 'gmx.com'].includes(domain);
      if (isExternalPublicDomain) return;
      const lower = email.toLowerCase();
      if (!recipientEmails.some(e => e.toLowerCase() === lower)) {
        recipientEmails.push(email);
      }
    });

    if (recipientEmails.length > 0) {
      // Send a single combined notification email where TO contains all assignees
      // and CC contains support@futura-it.com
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
