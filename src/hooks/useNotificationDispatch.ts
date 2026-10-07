import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { EMAIL_TEMPLATES, EMAIL_SUBJECTS, generateEmailTemplate } from '@/lib/emailTemplates';
import { sendEmail } from '@/lib/sendEmail';

export interface NotificationPayload {
  userId: string;
  userEmail: string;
  userName?: string;
  notificationType: string;
  title: string;
  message: string;
  moduleSource: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  priority?: string;
  emailTemplateKey?: keyof typeof EMAIL_TEMPLATES;
  emailTemplateData?: Record<string, any>;
  emailSubjectArgs?: any[];
}

export const useNotificationDispatch = () => {
  const { toast } = useToast();
  const { getPreference } = useNotificationPreferences();
  const { companyInfo } = useOrganizationSettings();

  // Send in-app notification
  const sendInAppNotification = async (payload: NotificationPayload) => {
    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: payload.userId,
        title: payload.title,
        message: payload.message,
        notification_type: 'system' as any,
        module_source: payload.moduleSource,
        related_entity_id: payload.relatedEntityId,
        related_entity_type: payload.relatedEntityType,
        priority: payload.priority || 'normal',
      });
    if (error) throw error;
  };

  // Send email notification via SMTP
  const sendEmailNotification = async (payload: NotificationPayload) => {
    const titleLower = String(payload.title || '').toLowerCase();
    const typeLower = String(payload.notificationType || '').toLowerCase();
    const entityTypeLower = String(payload.relatedEntityType || '').toLowerCase();

    const isLeadUpdateOrAssigned =
      typeLower === 'lead_assigned' ||
      typeLower === 'lead_updated' ||
      typeLower === 'lead_status_update' ||
      (entityTypeLower === 'lead' && (titleLower.includes('update') || titleLower.includes('status') || titleLower.includes('assign')));

    if (isLeadUpdateOrAssigned && !titleLower.includes('new lead created') && !titleLower.includes('new lead added')) {
      console.log(`[useNotificationDispatch] Suppressed email notification for lead update/assignment: ${payload.title}`);
      return;
    }

    let html: string;

    let subject: string;

    if (payload.emailTemplateKey && EMAIL_TEMPLATES[payload.emailTemplateKey]) {
      const templateFn = EMAIL_TEMPLATES[payload.emailTemplateKey] as Function;
      html = templateFn(payload.emailTemplateData || {});
      const subjectFn = EMAIL_SUBJECTS[payload.emailTemplateKey];
      subject = subjectFn
        ? subjectFn(...(payload.emailSubjectArgs || [payload.title]))
        : payload.title;
    } else {
      // Use generic template
      html = generateEmailTemplate({
        recipientName: payload.userName,
        entityName: payload.title,
        entityType: payload.relatedEntityType || 'Notification',
        moduleName: payload.moduleSource,
        actionType: 'updated',
        companyName: companyInfo?.name,
        companyLogo: companyInfo?.logo_url || undefined,
        brandColor: companyInfo?.brand_color,
        details: { 'Details': payload.message },
      });
      subject = `🔔 ${payload.title}`;
    }

    const data = await sendEmail({
      to: payload.userEmail,
      subject,
      html,
      email_type: 'notification',
      notification_type: payload.notificationType,
      module_source: payload.moduleSource,
    });
    return data;
  };

  // Main dispatch function - checks user preferences before sending
  const dispatchNotification = useMutation({
    mutationFn: async (payload: NotificationPayload) => {
      const pref = getPreference(payload.notificationType);
      const results: { inApp: boolean; email: boolean; errors: string[] } = {
        inApp: false,
        email: false,
        errors: [],
      };

      // Check in-app preference (default: enabled)
      const inAppEnabled = pref?.in_app_enabled ?? true;
      if (inAppEnabled) {
        try {
          await sendInAppNotification(payload);
          results.inApp = true;
        } catch (err) {
          results.errors.push(`In-app: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      // Check email preference (default: disabled unless mandatory)
      const emailEnabled = pref?.email_enabled ?? false;
      const isMandatory = pref?.is_mandatory ?? false;
      if (emailEnabled || isMandatory) {
        try {
          await sendEmailNotification(payload);
          results.email = true;
        } catch (err) {
          results.errors.push(`Email: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      return results;
    },
    onError: (error: Error) => {
      console.error('Notification dispatch error:', error);
    },
  });

  // Convenience methods for each module
  const notifyLeadAssigned = (data: {
    userId: string;
    userEmail: string;
    userName: string;
    leadName: string;
    assignedBy: string;
    source?: string;
    priority?: string;
    leadId?: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      userName: data.userName,
      notificationType: 'lead_assigned',
      title: `New Lead: ${data.leadName}`,
      message: `A new lead "${data.leadName}" has been assigned to you by ${data.assignedBy}.`,
      moduleSource: 'sales',
      relatedEntityId: data.leadId,
      relatedEntityType: 'lead',
      emailTemplateKey: 'lead_assigned',
      emailTemplateData: {
        leadName: data.leadName,
        assignedTo: data.userName,
        assignedBy: data.assignedBy,
        source: data.source,
        priority: data.priority,
      },
      emailSubjectArgs: [data.leadName],
    });
  };

  const notifyDealUpdated = (data: {
    userId: string;
    userEmail: string;
    dealName: string;
    status: string;
    updatedBy: string;
    value?: string;
    dealId?: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'deal_updated',
      title: `Deal Updated: ${data.dealName}`,
      message: `Deal "${data.dealName}" status changed to ${data.status} by ${data.updatedBy}.`,
      moduleSource: 'sales',
      relatedEntityId: data.dealId,
      relatedEntityType: 'deal',
      emailTemplateKey: 'deal_updated',
      emailTemplateData: {
        dealName: data.dealName,
        status: data.status,
        updatedBy: data.updatedBy,
        value: data.value,
      },
      emailSubjectArgs: [data.dealName, data.status],
    });
  };

  const notifyDealClosed = (data: {
    userId: string;
    userEmail: string;
    dealName: string;
    closedBy: string;
    value: string;
    client: string;
    dealId?: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'deal_closed',
      title: `Deal Closed: ${data.dealName}`,
      message: `Deal "${data.dealName}" has been closed by ${data.closedBy}. Value: ${data.value}`,
      moduleSource: 'sales',
      relatedEntityId: data.dealId,
      relatedEntityType: 'deal',
      emailTemplateKey: 'deal_closed',
      emailTemplateData: data,
      emailSubjectArgs: [data.dealName],
    });
  };

  const notifyPurchaseUpdate = (data: {
    userId: string;
    userEmail: string;
    requestTitle: string;
    actionBy: string;
    action: 'approved' | 'rejected';
    amount?: string;
    vendor?: string;
    reason?: string;
    purchaseId?: string;
  }) => {
    const key = data.action === 'approved' ? 'purchase_approved' : 'purchase_rejected';
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'purchase_approved',
      title: `Purchase ${data.action}: ${data.requestTitle}`,
      message: `Purchase request "${data.requestTitle}" has been ${data.action} by ${data.actionBy}.`,
      moduleSource: 'purchase',
      relatedEntityId: data.purchaseId,
      relatedEntityType: 'purchase_request',
      emailTemplateKey: key,
      emailTemplateData: {
        requestTitle: data.requestTitle,
        approvedBy: data.actionBy,
        rejectedBy: data.actionBy,
        amount: data.amount,
        vendor: data.vendor,
        reason: data.reason,
      },
      emailSubjectArgs: [data.requestTitle],
    });
  };

  const notifyHRUpdate = (data: {
    userId: string;
    userEmail: string;
    itemName: string;
    category: string;
    updatedBy: string;
    status?: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'hr_update',
      title: `HR Update: ${data.itemName}`,
      message: `${data.category} "${data.itemName}" has been updated by ${data.updatedBy}.`,
      moduleSource: 'hr',
      relatedEntityType: 'hr_item',
      emailTemplateKey: 'hr_update',
      emailTemplateData: data,
      emailSubjectArgs: [data.itemName],
    });
  };

  const notifyProposalUpdate = (data: {
    userId: string;
    userEmail: string;
    proposalName: string;
    client: string;
    actionBy: string;
    action: 'created' | 'approved';
    value?: string;
    proposalId?: string;
  }) => {
    const key = data.action === 'created' ? 'proposal_created' : 'proposal_approved';
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'lead_assigned', // maps to existing notification type
      title: `Proposal ${data.action}: ${data.proposalName}`,
      message: `Proposal "${data.proposalName}" for ${data.client} has been ${data.action} by ${data.actionBy}.`,
      moduleSource: 'proposals',
      relatedEntityId: data.proposalId,
      relatedEntityType: 'proposal',
      emailTemplateKey: key,
      emailTemplateData: {
        proposalName: data.proposalName,
        client: data.client,
        createdBy: data.actionBy,
        approvedBy: data.actionBy,
        value: data.value,
      },
      emailSubjectArgs: [data.proposalName],
    });
  };

  const notifyTaskAssigned = (data: {
    userId: string;
    userEmail: string;
    userName: string;
    taskTitle: string;
    assignedBy: string;
    dueDate?: string;
    priority?: string;
    taskId?: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      userName: data.userName,
      notificationType: 'task_assigned',
      title: `Task Assigned: ${data.taskTitle}`,
      message: `Task "${data.taskTitle}" has been assigned to you by ${data.assignedBy}.`,
      moduleSource: 'tasks',
      relatedEntityId: data.taskId,
      relatedEntityType: 'task',
      emailTemplateKey: 'task_assigned',
      emailTemplateData: {
        taskTitle: data.taskTitle,
        assignedTo: data.userName,
        assignedBy: data.assignedBy,
        dueDate: data.dueDate,
        priority: data.priority,
      },
      emailSubjectArgs: [data.taskTitle],
    });
  };

  const notifySLAWarning = (data: {
    userId: string;
    userEmail: string;
    entityName: string;
    entityType: string;
    deadline: string;
    hoursLeft: string;
  }) => {
    return dispatchNotification.mutateAsync({
      userId: data.userId,
      userEmail: data.userEmail,
      notificationType: 'sla_warning',
      title: `SLA Warning: ${data.entityName}`,
      message: `SLA deadline for "${data.entityName}" is approaching. ${data.hoursLeft} hours remaining.`,
      moduleSource: 'sales',
      relatedEntityType: data.entityType,
      priority: 'high',
      emailTemplateKey: 'sla_warning',
      emailTemplateData: data,
      emailSubjectArgs: [data.entityName],
    });
  };

  // Send test email
  const sendTestEmail = useMutation({
    mutationFn: async ({ to, smtpConfig }: { to: string; smtpConfig?: any }) => {
      const html = generateEmailTemplate({
        recipientName: 'Admin',
        entityName: 'SMTP Test',
        entityType: 'System Test',
        moduleName: 'Admin',
        actionType: 'completed',
        companyName: companyInfo?.name,
        companyLogo: companyInfo?.logo_url || undefined,
        brandColor: companyInfo?.brand_color,
        details: {
          'Status': '✅ Working',
          'Server Time': new Date().toLocaleString(),
          'Sender': smtpConfig?.from_email || 'System',
        },
      });

      return sendEmail({
        to,
        subject: '✅ CRM Email Test - SMTP Configuration Verified',
        html,
        test_mode: true,
        smtp_config: smtpConfig,
      });
    },
    onSuccess: (data) => {
      if (data?.demo) {
        toast({
          title: 'Email Logged (Demo Mode)',
          description: 'No SMTP provider configured. Email was logged but not sent.',
          variant: 'default',
        });
      } else {
        toast({ title: 'Test Email Sent!', description: 'Check your inbox for the test email.' });
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Test Email Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    dispatchNotification,
    sendTestEmail,
    // Module-specific helpers
    notifyLeadAssigned,
    notifyDealUpdated,
    notifyDealClosed,
    notifyPurchaseUpdate,
    notifyHRUpdate,
    notifyProposalUpdate,
    notifyTaskAssigned,
    notifySLAWarning,
  };
};
