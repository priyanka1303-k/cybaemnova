// Email template engine for CRM notification emails
// Generates branded HTML emails for all module notifications

export interface EmailTemplateData {
  recipientName?: string;
  entityName?: string;
  entityType?: string;
  entityId?: string;
  moduleName?: string;
  actionType?: string;
  actionBy?: string;
  details?: Record<string, string>;
  ctaUrl?: string;
  ctaLabel?: string;
  companyName?: string;
  companyLogo?: string;
  brandColor?: string;
}

const DEFAULT_BRAND_COLOR = '#3b82f6';
const DEFAULT_COMPANY = 'CRM System';

function getModuleColor(module: string): string {
  const colors: Record<string, string> = {
    sales: '#3b82f6',
    leads: '#3b82f6',
    deals: '#8b5cf6',
    purchase: '#f59e0b',
    hr: '#10b981',
    proposals: '#6366f1',
    tasks: '#ef4444',
    delivery: '#06b6d4',
    finance: '#f97316',
    admin: '#64748b',
  };
  return colors[module.toLowerCase()] || DEFAULT_BRAND_COLOR;
}

function getActionIcon(action: string): string {
  const icons: Record<string, string> = {
    created: '🆕',
    updated: '✏️',
    assigned: '👤',
    approved: '✅',
    rejected: '❌',
    completed: '🎉',
    overdue: '⏰',
    warning: '⚠️',
    closed: '🔒',
    comment: '💬',
    reminder: '🔔',
    escalated: '🚨',
  };
  return icons[action.toLowerCase()] || '📧';
}

export function generateEmailTemplate(data: EmailTemplateData): string {
  const brandColor = data.brandColor || DEFAULT_BRAND_COLOR;
  const companyName = data.companyName || DEFAULT_COMPANY;
  const moduleColor = data.moduleName ? getModuleColor(data.moduleName) : brandColor;
  const icon = data.actionType ? getActionIcon(data.actionType) : '📧';

  const detailsHtml = data.details
    ? Object.entries(data.details)
        .map(([key, value]) => `
          <tr>
            <td style="padding: 8px 12px; color: #64748b; font-size: 13px; border-bottom: 1px solid #f1f5f9; width: 140px;">${key}</td>
            <td style="padding: 8px 12px; color: #1e293b; font-size: 13px; border-bottom: 1px solid #f1f5f9; font-weight: 500;">${value}</td>
          </tr>
        `)
        .join('')
    : '';

  const ctaHtml = data.ctaUrl
    ? `<div style="text-align: center; margin: 24px 0;">
         <a href="${data.ctaUrl}" style="display: inline-block; background-color: ${moduleColor}; color: #ffffff; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 14px;">
           ${data.ctaLabel || 'View Details'}
         </a>
       </div>`
    : '';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.entityType || 'Notification'}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, ${moduleColor}, ${moduleColor}dd); padding: 24px 32px; text-align: center;">
        ${data.companyLogo ? `<img src="${data.companyLogo}" alt="${companyName}" style="max-height: 40px; margin-bottom: 12px;" />` : ''}
        <h1 style="color: #ffffff; font-size: 18px; margin: 0; font-weight: 600;">${companyName}</h1>
        ${data.moduleName ? `<p style="color: rgba(255,255,255,0.85); font-size: 12px; margin: 4px 0 0; text-transform: uppercase; letter-spacing: 1px;">${data.moduleName} Module</p>` : ''}
      </td>
    </tr>
    
    <!-- Content -->
    <tr>
      <td style="padding: 32px;">
        <!-- Action Badge -->
        <div style="text-align: center; margin-bottom: 20px;">
          <span style="font-size: 32px;">${icon}</span>
        </div>
        
        <!-- Greeting -->
        ${data.recipientName ? `<p style="color: #334155; font-size: 15px; margin: 0 0 8px;">Hi ${data.recipientName},</p>` : ''}
        
        <!-- Main Message -->
        <h2 style="color: #0f172a; font-size: 18px; margin: 0 0 16px; text-align: center;">
          ${data.entityType || 'Item'} ${data.actionType ? data.actionType.charAt(0).toUpperCase() + data.actionType.slice(1) : 'Updated'}
        </h2>
        
        ${data.entityName ? `
        <div style="background-color: #f8fafc; border-left: 4px solid ${moduleColor}; padding: 12px 16px; margin: 16px 0; border-radius: 0 6px 6px 0;">
          <p style="margin: 0; color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">
            ${data.entityType || 'Item'}
          </p>
          <p style="margin: 4px 0 0; color: #0f172a; font-size: 15px; font-weight: 600;">${data.entityName}</p>
        </div>
        ` : ''}
        
        ${data.actionBy ? `<p style="color: #64748b; font-size: 13px; margin: 8px 0;">Action by: <strong style="color: #334155;">${data.actionBy}</strong></p>` : ''}
        
        <!-- Details Table -->
        ${detailsHtml ? `
        <table cellpadding="0" cellspacing="0" width="100%" style="margin: 16px 0; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
          ${detailsHtml}
        </table>
        ` : ''}
        
        <!-- CTA -->
        ${ctaHtml}
      </td>
    </tr>
    
    <!-- Footer -->
    <tr>
      <td style="background-color: #f8fafc; padding: 20px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">
          This is an automated notification from ${companyName}.
        </p>
        <p style="color: #94a3b8; font-size: 11px; margin: 8px 0 0;">
          You can manage your notification preferences in Settings → Notifications.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Pre-built template generators for each module
export const EMAIL_TEMPLATES = {
  // Sales Module
  lead_assigned: (data: { leadName: string; assignedTo: string; assignedBy: string; source?: string; priority?: string }) =>
    generateEmailTemplate({
      recipientName: data.assignedTo,
      entityName: data.leadName,
      entityType: 'Lead',
      moduleName: 'Sales',
      actionType: 'assigned',
      actionBy: data.assignedBy,
      details: {
        'Lead Name': data.leadName,
        'Source': data.source || 'Direct',
        'Priority': data.priority || 'Normal',
        'Assigned By': data.assignedBy,
      },
    }),

  deal_updated: (data: { dealName: string; status: string; updatedBy: string; value?: string }) =>
    generateEmailTemplate({
      entityName: data.dealName,
      entityType: 'Deal',
      moduleName: 'Deals',
      actionType: 'updated',
      actionBy: data.updatedBy,
      details: {
        'Deal Name': data.dealName,
        'Status': data.status,
        'Value': data.value || 'N/A',
        'Updated By': data.updatedBy,
      },
    }),

  deal_closed: (data: { dealName: string; closedBy: string; value: string; client: string }) =>
    generateEmailTemplate({
      entityName: data.dealName,
      entityType: 'Deal',
      moduleName: 'Deals',
      actionType: 'closed',
      actionBy: data.closedBy,
      details: {
        'Deal': data.dealName,
        'Client': data.client,
        'Value': data.value,
        'Closed By': data.closedBy,
      },
    }),

  // Purchase Module
  purchase_approved: (data: { requestTitle: string; approvedBy: string; amount: string; vendor?: string }) =>
    generateEmailTemplate({
      entityName: data.requestTitle,
      entityType: 'Purchase Request',
      moduleName: 'Purchase',
      actionType: 'approved',
      actionBy: data.approvedBy,
      details: {
        'Request': data.requestTitle,
        'Amount': data.amount,
        'Vendor': data.vendor || 'N/A',
        'Approved By': data.approvedBy,
      },
    }),

  purchase_rejected: (data: { requestTitle: string; rejectedBy: string; reason?: string }) =>
    generateEmailTemplate({
      entityName: data.requestTitle,
      entityType: 'Purchase Request',
      moduleName: 'Purchase',
      actionType: 'rejected',
      actionBy: data.rejectedBy,
      details: {
        'Request': data.requestTitle,
        'Rejected By': data.rejectedBy,
        'Reason': data.reason || 'No reason provided',
      },
    }),

  // HR Module
  hr_update: (data: { itemName: string; category: string; updatedBy: string; status?: string }) =>
    generateEmailTemplate({
      entityName: data.itemName,
      entityType: 'HR Update',
      moduleName: 'HR',
      actionType: 'updated',
      actionBy: data.updatedBy,
      details: {
        'Item': data.itemName,
        'Category': data.category,
        'Status': data.status || 'Updated',
        'By': data.updatedBy,
      },
    }),

  // Proposal Module
  proposal_created: (data: { proposalName: string; client: string; createdBy: string; value?: string }) =>
    generateEmailTemplate({
      entityName: data.proposalName,
      entityType: 'Proposal',
      moduleName: 'Proposals',
      actionType: 'created',
      actionBy: data.createdBy,
      details: {
        'Proposal': data.proposalName,
        'Client': data.client,
        'Value': data.value || 'N/A',
        'Created By': data.createdBy,
      },
    }),

  proposal_approved: (data: { proposalName: string; approvedBy: string; client: string }) =>
    generateEmailTemplate({
      entityName: data.proposalName,
      entityType: 'Proposal',
      moduleName: 'Proposals',
      actionType: 'approved',
      actionBy: data.approvedBy,
      details: {
        'Proposal': data.proposalName,
        'Client': data.client,
        'Approved By': data.approvedBy,
      },
    }),

  // Task Module
  task_assigned: (data: { taskTitle: string; assignedTo: string; assignedBy: string; dueDate?: string; priority?: string }) =>
    generateEmailTemplate({
      recipientName: data.assignedTo,
      entityName: data.taskTitle,
      entityType: 'Task',
      moduleName: 'Tasks',
      actionType: 'assigned',
      actionBy: data.assignedBy,
      details: {
        'Task': data.taskTitle,
        'Due Date': data.dueDate || 'Not set',
        'Priority': data.priority || 'Normal',
        'Assigned By': data.assignedBy,
      },
    }),

  task_overdue: (data: { taskTitle: string; dueDate: string; assignee: string }) =>
    generateEmailTemplate({
      recipientName: data.assignee,
      entityName: data.taskTitle,
      entityType: 'Task',
      moduleName: 'Tasks',
      actionType: 'overdue',
      details: {
        'Task': data.taskTitle,
        'Due Date': data.dueDate,
        'Status': 'Overdue',
      },
    }),

  // SLA
  sla_warning: (data: { entityName: string; entityType: string; deadline: string; hoursLeft: string }) =>
    generateEmailTemplate({
      entityName: data.entityName,
      entityType: data.entityType,
      moduleName: 'Sales',
      actionType: 'warning',
      details: {
        'Item': data.entityName,
        'Type': data.entityType,
        'SLA Deadline': data.deadline,
        'Hours Remaining': data.hoursLeft,
      },
    }),

  sla_breach: (data: { entityName: string; entityType: string; deadline: string }) =>
    generateEmailTemplate({
      entityName: data.entityName,
      entityType: data.entityType,
      moduleName: 'Sales',
      actionType: 'escalated',
      details: {
        'Item': data.entityName,
        'Type': data.entityType,
        'SLA Deadline': data.deadline,
        'Status': '🔴 BREACHED',
      },
    }),

  // Generic
  generic: (data: { title: string; message: string; module?: string; action?: string }) =>
    generateEmailTemplate({
      entityName: data.title,
      entityType: 'Notification',
      moduleName: data.module || 'System',
      actionType: data.action || 'updated',
      details: {
        'Details': data.message,
      },
    }),
};

// Subject line generators
export const EMAIL_SUBJECTS: Record<string, (...args: any[]) => string> = {
  lead_assigned: (leadName: string) => `📋 New Lead Assigned: ${leadName}`,
  deal_updated: (dealName: string, status: string) => `📊 Deal Updated: ${dealName} → ${status}`,
  deal_closed: (dealName: string) => `🎉 Deal Closed: ${dealName}`,
  purchase_approved: (title: string) => `✅ Purchase Approved: ${title}`,
  purchase_rejected: (title: string) => `❌ Purchase Rejected: ${title}`,
  hr_update: (item: string) => `👥 HR Update: ${item}`,
  proposal_created: (name: string) => `📄 New Proposal: ${name}`,
  proposal_approved: (name: string) => `✅ Proposal Approved: ${name}`,
  task_assigned: (title: string) => `📌 Task Assigned: ${title}`,
  task_overdue: (title: string) => `⏰ Task Overdue: ${title}`,
  sla_warning: (entity: string) => `⚠️ SLA Warning: ${entity}`,
  sla_breach: (entity: string) => `🚨 SLA Breach: ${entity}`,
  generic: (title: string) => `🔔 ${title}`,
};
