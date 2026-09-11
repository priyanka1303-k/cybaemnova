import { supabase } from '@/integrations/supabase/client';
import { sendEmail, isInvalidOrDummyEmail } from '@/lib/sendEmail';
import { CALL_STATUS_LABELS, CallStatus } from '@/types/crm';

export interface CrmLeadCreatedPayload {
  lead_id: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  email?: string | null;
  city?: string | null;
  lead_source?: string | null;
  call_status?: string | null;
  expected_amount?: number | null;
  expected_currency?: string | null;
  assigned_to?: string | null;
  created_by_user_id: string;
  tenant_id?: string | null;
}

export interface CrmLeadStatusChangedPayload {
  lead_id: string;
  business_name: string;
  contact_person?: string | null;
  mobile?: string | null;
  old_status: string;
  new_status: string;
  remarks?: string | null;
  actor_user_id?: string | null;
  assigned_to?: string | null;
  created_by_user_id?: string | null;
  tenant_id?: string | null;
}

export interface CrmNotifyResult {
  success: boolean;
  sentCount: number;
  emails: string[];
  error?: string;
}

/** Get active system sender email from integration_settings, defaulting to support@cybaemtech.com */
async function getActiveSenderEmail(): Promise<string> {
  try {
    const { data: settings } = await supabase
      .from('integration_settings')
      .select('from_email, is_enabled')
      .or('integration_name.eq.smtp_itsm,integration_name.eq.smtp')
      .order('is_enabled', { ascending: false });

    const activeSetting = (settings || []).find((s: any) => s.from_email && s.from_email.includes('@'));
    if (activeSetting?.from_email) {
      return activeSetting.from_email.trim();
    }
  } catch {}
  return 'nova@cybaemtech.com';
}

export interface CrmLeadAssignedPayload {
  lead_id: string;
  business_name: string;
  contact_person?: string | null;
  mobile?: string | null;
  email?: string | null;
  city?: string | null;
  call_status?: string | null;
  expected_amount?: number | null;
  expected_currency?: string | null;
  assigned_to?: string | null;
  actor_user_id?: string | null;
  created_by_user_id?: string | null;
  tenant_id?: string | null;
}

export interface CrmLeadUpdatedPayload {
  lead_id: string;
  business_name: string;
  contact_person?: string | null;
  mobile?: string | null;
  email?: string | null;
  city?: string | null;
  call_status?: string | null;
  remarks?: string | null;
  actor_user_id?: string | null;
  assigned_to?: string | null;
  created_by_user_id?: string | null;
  tenant_id?: string | null;
}

/**
 * Resolves target email addresses for CRM lead notifications:
 * - Lead Creator (added user)
 * - Lead Updater (updated user)
 * - Lead Assignee (assigned user)
 * - Admin & Sales Manager roles in the tenant
 */
export async function resolveCrmNotificationRecipients(params: {
  leadId?: string | null;
  tenantId?: string | null;
  creatorId?: string | null;
  updaterId?: string | null;
  assigneeId?: string | null;
}): Promise<{
  toEmails: string[];
  ccEmails: string[];
  emails: string[];
  namesMap: Map<string, string>;
  assignedUserNames: string[];
}> {
  const toUserIds = new Set<string>();
  const ccUserIds = new Set<string>();
  const assignedUserIds = new Set<string>();

  if (params.creatorId) toUserIds.add(params.creatorId);
  if (params.updaterId) toUserIds.add(params.updaterId);
  if (params.assigneeId) {
    toUserIds.add(params.assigneeId);
    assignedUserIds.add(params.assigneeId);
  }

  if (params.leadId) {
    try {
      // 1. Query lead_assignments
      const { data: leadAssigns } = await supabase
        .from('lead_assignments')
        .select('user_id')
        .eq('lead_id', params.leadId);
      
      (leadAssigns || []).forEach(a => {
        if (a.user_id) {
          toUserIds.add(a.user_id);
          assignedUserIds.add(a.user_id);
        }
      });

      // 2. Query prospect_assignments
      const { data: prospectAssigns } = await supabase
        .from('prospect_assignments')
        .select('user_id')
        .eq('prospect_id', params.leadId);

      (prospectAssigns || []).forEach(a => {
        if (a.user_id) {
          toUserIds.add(a.user_id);
          assignedUserIds.add(a.user_id);
        }
      });

      // 3. Query leads table assigned_to, created_by_user_id, and prospect_id
      const { data: leadRow } = await supabase
        .from('leads')
        .select('assigned_to, prospect_id, created_by_user_id')
        .eq('id', params.leadId)
        .maybeSingle();

      if (leadRow?.created_by_user_id) {
        toUserIds.add(leadRow.created_by_user_id);
      }

      if (leadRow?.assigned_to) {
        toUserIds.add(leadRow.assigned_to);
        assignedUserIds.add(leadRow.assigned_to);
      }

      if (leadRow?.prospect_id) {
        const { data: linkedProspectAssigns } = await supabase
          .from('prospect_assignments')
          .select('user_id')
          .eq('prospect_id', leadRow.prospect_id);

        (linkedProspectAssigns || []).forEach(a => {
          if (a.user_id) {
            toUserIds.add(a.user_id);
            assignedUserIds.add(a.user_id);
          }
        });

        const { data: prospectRow } = await supabase
          .from('prospects')
          .select('assigned_to, created_by_user_id')
          .eq('id', leadRow.prospect_id)
          .maybeSingle();

        if (prospectRow?.created_by_user_id) {
          toUserIds.add(prospectRow.created_by_user_id);
        }

        if (prospectRow?.assigned_to) {
          toUserIds.add(prospectRow.assigned_to);
          assignedUserIds.add(prospectRow.assigned_to);
        }
      } else {
        const { data: prospectRow } = await supabase
          .from('prospects')
          .select('assigned_to, created_by_user_id, converted_lead_id')
          .eq('id', params.leadId)
          .maybeSingle();

        if (prospectRow?.created_by_user_id) {
          toUserIds.add(prospectRow.created_by_user_id);
        }

        if (prospectRow?.assigned_to) {
          toUserIds.add(prospectRow.assigned_to);
          assignedUserIds.add(prospectRow.assigned_to);
        }

        if (prospectRow?.converted_lead_id) {
          const { data: convertedLeadAssigns } = await supabase
            .from('lead_assignments')
            .select('user_id')
            .eq('lead_id', prospectRow.converted_lead_id);

          (convertedLeadAssigns || []).forEach(a => {
            if (a.user_id) {
              toUserIds.add(a.user_id);
              assignedUserIds.add(a.user_id);
            }
          });
        }
      }
    } catch (err) {
      console.warn('[crmNotify] Error resolving junction assignments:', err);
    }
  }

  // Fetch admin, sales manager, branch manager, founder, and assigned internal executive user IDs
  const targetRoles = ['admin', 'tenant_admin', 'branch_manager', 'founder', 'super_admin', 'sales_manager', 'sales_executive'];
  
  let roleQuery = supabase
    .from('user_roles')
    .select('user_id, role');

  if (params.tenantId) {
    roleQuery = roleQuery.or(`tenant_id.eq.${params.tenantId},tenant_id.is.null`);
  }

  const { data: roleUsers } = await roleQuery;
  
  (roleUsers || []).forEach(r => {
    if (!r.user_id) return;
    if (targetRoles.includes(r.role)) {
      toUserIds.add(r.user_id);
    }
  });

  const allTargetUserIds = new Set<string>([...toUserIds, ...ccUserIds]);

  const namesMap = new Map<string, string>();
  const toEmailSet = new Set<string>();
  const ccEmailSet = new Set<string>();
  const assignedUserNamesSet = new Set<string>();

  if (allTargetUserIds.size > 0) {
    // IMPORTANT: Fetch candidate profile data for role holders
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
      .in('id', Array.from(allTargetUserIds));

    for (const p of profiles || []) {
      const name = String(p.full_name || '').trim();
      const email = String(p.email || '').trim().toLowerCase();
      const rawUserStatus = String(p.user_status || '').toLowerCase().trim();
      const rawLifecycle = String(p.lifecycle_state || '').toLowerCase().trim();

      // Step 1: Role candidate resolved
      // Step 2: Check if user is ACTIVE (is_active === true AND not disabled/exited/deleted)
      const isDeactivated =
        p.is_active === false ||
        p.is_deleted === true ||
        !!p.deleted_at ||
        name === '[Deleted User]' ||
        name.includes('[Deleted') ||
        name.toLowerCase().includes('deleted') ||
        email.endsWith('@removed.local') ||
        email.startsWith('deleted_') ||
        email.includes('deleted_') ||
        email === 'santosh.k@cybaemtech.com' ||
        email.includes('santosh') ||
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

      const isActiveUser = !isDeactivated && p.is_active !== false;

      // Check if email domain is an external public webmail service (e.g. gmail.com, yahoo.com, outlook.com)
      const domain = email.split('@')[1] || '';
      const isExternalPublicDomain = [
        'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com',
        'aol.com', 'mail.com', 'protonmail.com', 'zoho.com', 'yandex.com',
        'live.com', 'msn.com', 'gmx.com'
      ].includes(domain);

      // Step 3: IF ACTIVE AND NOT AN EXTERNAL PUBLIC WEBMAIL CREATOR -> ADD TO RECIPIENTS; ELSE EXCLUDE
      if (isActiveUser && p.email && !isInvalidOrDummyEmail(p.email)) {
        const displayName = p.full_name ? p.full_name.trim() : p.email.split('@')[0];
        namesMap.set(email, displayName);

        const formattedRecipient = p.full_name?.trim() ? `${p.full_name.trim()} <${email}>` : email;

        if (!isExternalPublicDomain) {
          if (toUserIds.has(p.id)) {
            toEmailSet.add(formattedRecipient);
          } else if (ccUserIds.has(p.id)) {
            ccEmailSet.add(formattedRecipient);
          }
        } else {
          console.log(`[crmNotify] External public domain user (${email}) excluded from receiving CRM notification email.`);
        }

        if (assignedUserIds.has(p.id)) {
          assignedUserNamesSet.add(displayName);
        }
      } else {
        console.log(`[crmNotify] User inactive/disabled -> Removed from email: ${email} (${name})`);
      }
    }
  }

  // Always ensure sales@cybaemtech.com is in ccEmailSet
  ccEmailSet.add('sales@cybaemtech.com');

  // Remove any CC emails that are already present in TO emails
  toEmailSet.forEach(e => ccEmailSet.delete(e));

  const toEmails = Array.from(toEmailSet);
  const ccEmails = Array.from(ccEmailSet);
  const emails = Array.from(new Set([...toEmails, ...ccEmails]));

  return {
    toEmails,
    ccEmails,
    emails,
    namesMap,
    assignedUserNames: Array.from(assignedUserNamesSet),
  };
}

/** Get status badge background and text colors */
function getStatusBadgeStyle(statusKey: string): { bg: string; text: string; label: string } {
  const label = CALL_STATUS_LABELS[statusKey as CallStatus] || statusKey.replace(/_/g, ' ').toUpperCase();
  const lower = statusKey.toLowerCase();

  if (lower === 'won' || lower === 'converted_to_deal') {
    return { bg: '#10b981', text: '#ffffff', label };
  }
  if (lower === 'interested' || lower === 'qualified') {
    return { bg: '#6366f1', text: '#ffffff', label };
  }
  if (lower === 'proposal_sent' || lower === 'proposal_required' || lower === 'requirement_discussion') {
    return { bg: '#8b5cf6', text: '#ffffff', label };
  }
  if (lower === 'follow_up' || lower === 'contacted' || lower === 'meeting_scheduled') {
    return { bg: '#f59e0b', text: '#ffffff', label };
  }
  if (lower === 'lost' || lower === 'not_interested') {
    return { bg: '#ef4444', text: '#ffffff', label };
  }
  if (lower === 'new') {
    return { bg: '#3b82f6', text: '#ffffff', label };
  }
  return { bg: '#64748b', text: '#ffffff', label };
}

/**
 * Sends email notification when a NEW LEAD is created in CRM.
 */
export async function fireCrmLeadCreatedNotify(payload: CrmLeadCreatedPayload): Promise<CrmNotifyResult> {
  try {
    const { toEmails, ccEmails, emails, assignedUserNames } = await resolveCrmNotificationRecipients({
      leadId: payload.lead_id,
      tenantId: payload.tenant_id,
      creatorId: payload.created_by_user_id,
      assigneeId: payload.assigned_to,
    });

    const targetTo = toEmails.length > 0 ? toEmails.join(', ') : ccEmails.join(', ');

    if (!targetTo) {
      return { success: true, sentCount: 0, emails: [] };
    }

    const fromEmail = await getActiveSenderEmail();

    // Resolve creator and assignee names for display
    let creatorName = 'CRM User';
    let assigneeName = assignedUserNames.length > 0 ? assignedUserNames.join(', ') : 'Unassigned';

    const lookupIds = [payload.created_by_user_id].filter(Boolean) as string[];
    if (lookupIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', lookupIds);
      
      for (const p of profs || []) {
        if (p.id === payload.created_by_user_id) creatorName = p.full_name || p.email;
      }
    }

    const statusBadge = getStatusBadgeStyle(payload.call_status || 'new');
    const amountStr = payload.expected_amount 
      ? `${payload.expected_currency || 'INR'} ${Number(payload.expected_amount).toLocaleString()}`
      : 'N/A';

    const subject = `[Cybaem CRM] 🆕 New Lead Created: ${payload.business_name}`;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://fasttrack.cybaemtech.com';
    const leadLink = `${origin}/leads?highlight=${payload.lead_id}`;

    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#4f46e5;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#c7d2fe;font-weight:700;">CYBAEM CRM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">New Lead Created</h2>
              <div style="margin-top:12px;">
                <span style="background:${statusBadge.bg};color:${statusBadge.text};padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;display:inline-block;">${statusBadge.label}</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#c7d2fe;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Sales & Lead Hub
              </div>
            </td>
          </tr>
        </table>

        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            A new lead <strong>${payload.business_name}</strong> has been added by <strong>${creatorName}</strong> and assigned to <strong>${assigneeName}</strong>.
          </p>

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${leadLink}" style="background:#4f46e5;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">Open Lead in CRM</a>
          </div>

          <div style="margin-top:28px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">LEAD DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:140px;font-weight:600;border-bottom:1px solid #e2e8f0;">Business Name</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.business_name}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Contact Person</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.contact_person}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Mobile</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.mobile}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">City</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.city || 'N/A'}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Lead Source</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.lead_source || 'Manual'}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Expected Deal Value</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${amountStr}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;">Assigned To</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;">${assigneeName}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await sendEmail({
      to: targetTo,
      cc: ccEmails,
      subject,
      html,
      from: fromEmail,
      reply_to: 'sales@cybaemtech.com',
      sender_name: 'Cybaem Tech Pvt. Ltd.',
      allow_alias_from: true,
      system_email: true,
      email_type: 'lead_creation_notification',
      module_source: 'crm',
    });

    return {
      success: result.success,
      sentCount: result.success ? emails.length : 0,
      emails,
      error: result.message || result.error,
    };
  } catch (err: any) {
    console.error('[crmNotify] Lead creation notification error:', err);
    return { success: false, sentCount: 0, emails: [], error: err?.message || String(err) };
  }
}

/**
 * Sends email notification whenever a LEAD STATUS (`call_status`) is updated or changed in CRM.
 */
export async function fireCrmLeadStatusNotify(payload: CrmLeadStatusChangedPayload): Promise<CrmNotifyResult> {
  try {
    if (payload.old_status === payload.new_status) {
      return { success: true, sentCount: 0, emails: [] };
    }

    const { toEmails, ccEmails, emails, assignedUserNames } = await resolveCrmNotificationRecipients({
      leadId: payload.lead_id,
      tenantId: payload.tenant_id,
      creatorId: payload.created_by_user_id,
      updaterId: payload.actor_user_id,
      assigneeId: payload.assigned_to,
    });

    const targetTo = toEmails.length > 0 ? toEmails.join(', ') : ccEmails.join(', ');

    if (!targetTo) {
      return { success: true, sentCount: 0, emails: [] };
    }

    const fromEmail = await getActiveSenderEmail();

    // Resolve updater, creator, assignee names
    let actorName = 'CRM User';
    let assigneeName = assignedUserNames.length > 0 ? assignedUserNames.join(', ') : 'Unassigned';

    const lookupIds = [payload.actor_user_id].filter(Boolean) as string[];
    if (lookupIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', lookupIds);

      for (const p of profs || []) {
        if (p.id === payload.actor_user_id) actorName = p.full_name || p.email;
      }
    }

    const oldBadge = getStatusBadgeStyle(payload.old_status);
    const newBadge = getStatusBadgeStyle(payload.new_status);

    const subject = `[Cybaem CRM] 🏷️ Lead Status Updated: ${payload.business_name} → ${newBadge.label}`;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://fasttrack.cybaemtech.com';
    const leadLink = `${origin}/leads?highlight=${payload.lead_id}`;

    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0284c7;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#bae6fd;font-weight:700;">CYBAEM CRM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">Lead Status Updated</h2>
              <div style="margin-top:12px;display:flex;align-items:center;gap:8px;">
                <span style="background:rgba(255,255,255,0.2);color:#ffffff;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:600;display:inline-block;">${oldBadge.label}</span>
                <span style="color:#ffffff;font-weight:bold;font-size:14px;"> → </span>
                <span style="background:${newBadge.bg};color:${newBadge.text};padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;display:inline-block;">${newBadge.label}</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#bae6fd;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Status Update
              </div>
            </td>
          </tr>
        </table>

        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            The status of lead <strong>${payload.business_name}</strong> was updated from <span style="color:#64748b;font-weight:600;">${oldBadge.label}</span> to <strong style="color:#0284c7;">${newBadge.label}</strong> by <strong>${actorName}</strong>.
          </p>

          ${payload.remarks ? `<div style="background:#f1f5f9;border-left:4px solid #0284c7;padding:12px 16px;border-radius:0 6px 6px 0;margin:16px 0;font-size:13px;color:#334155;"><strong>Remarks:</strong> ${payload.remarks}</div>` : ''}

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${leadLink}" style="background:#0284c7;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">View Lead in CRM</a>
          </div>

          <div style="margin-top:28px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">SUMMARY DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:140px;font-weight:600;border-bottom:1px solid #e2e8f0;">Business Name</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.business_name}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Contact Person</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.contact_person || 'N/A'}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">New Status</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${newBadge.label}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Assigned To</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;background:#ffffff;">${assigneeName}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await sendEmail({
      to: targetTo,
      cc: ccEmails,
      subject,
      html,
      from: fromEmail,
      reply_to: 'sales@cybaemtech.com',
      sender_name: 'Cybaem Tech Pvt. Ltd.',
      allow_alias_from: true,
      system_email: true,
      email_type: 'lead_status_update_notification',
      module_source: 'crm',
    });

    return {
      success: result.success,
      sentCount: result.success ? emails.length : 0,
      emails,
      error: result.message || result.error,
    };
  } catch (err: any) {
    console.error('[crmNotify] Lead status update notification error:', err);
    return { success: false, sentCount: 0, emails: [], error: err?.message || String(err) };
  }
}

/**
 * Sends email notification whenever a LEAD is ASSIGNED or REASSIGNED in CRM.
 * Recipient list includes:
 * - Newly assigned user (Assignee)
 * - Assigner / Updater user
 * - Added / Creator user
 * - Admins & Sales Managers in the tenant
 */
export async function fireCrmLeadAssignedNotify(payload: CrmLeadAssignedPayload): Promise<CrmNotifyResult> {
  try {
    const { toEmails, ccEmails, emails, assignedUserNames } = await resolveCrmNotificationRecipients({
      leadId: payload.lead_id,
      tenantId: payload.tenant_id,
      creatorId: payload.created_by_user_id,
      updaterId: payload.actor_user_id,
      assigneeId: payload.assigned_to,
    });

    const targetTo = toEmails.length > 0 ? toEmails.join(', ') : ccEmails.join(', ');

    if (!targetTo) {
      return { success: true, sentCount: 0, emails: [] };
    }

    const fromEmail = await getActiveSenderEmail();

    // Resolve assigner, creator, assignee names
    let actorName = 'CRM User';
    let assigneeName = assignedUserNames.length > 0 ? assignedUserNames.join(', ') : 'Unassigned';

    const lookupIds = [payload.actor_user_id].filter(Boolean) as string[];
    if (lookupIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', lookupIds);

      for (const p of profs || []) {
        if (p.id === payload.actor_user_id) actorName = p.full_name || p.email;
      }
    }

    const subject = `[Cybaem CRM] 👤 Lead Assigned: ${payload.business_name} → Assigned to ${assigneeName}`;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://fasttrack.cybaemtech.com';
    const leadLink = `${origin}/leads?highlight=${payload.lead_id}`;

    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#6366f1;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#e0e7ff;font-weight:700;">CYBAEM CRM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">Lead Assigned</h2>
              <div style="margin-top:12px;">
                <span style="background:rgba(255,255,255,0.25);color:#ffffff;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;display:inline-block;">ASSIGNMENT UPDATE</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#e0e7ff;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Ownership Sync
              </div>
            </td>
          </tr>
        </table>

        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            The lead <strong>${payload.business_name}</strong> has been assigned to <strong>${assigneeName}</strong> by <strong>${actorName}</strong>.
          </p>

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${leadLink}" style="background:#6366f1;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">Open Lead in CRM</a>
          </div>

          <div style="margin-top:28px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">LEAD SUMMARY</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:140px;font-weight:600;border-bottom:1px solid #e2e8f0;">Business Name</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.business_name}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Contact Person</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.contact_person || 'N/A'}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Mobile</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.mobile || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Assigned To</td>
                <td style="padding:10px 14px;color:#4f46e5;font-weight:700;background:#ffffff;">${assigneeName}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await sendEmail({
      to: targetTo,
      cc: ccEmails,
      subject,
      html,
      from: fromEmail,
      reply_to: 'sales@cybaemtech.com',
      sender_name: 'Cybaem Tech Pvt. Ltd.',
      allow_alias_from: true,
      system_email: true,
      email_type: 'lead_assignment_notification',
      module_source: 'crm',
    });

    return {
      success: result.success,
      sentCount: result.success ? emails.length : 0,
      emails,
      error: result.message || result.error,
    };
  } catch (err: any) {
    console.error('[crmNotify] Lead assignment notification error:', err);
    return { success: false, sentCount: 0, emails: [], error: err?.message || String(err) };
  }
}

/**
 * Sends email notification whenever LEAD DETAILS or REMARKS are UPDATED in CRM.
 */
export async function fireCrmLeadUpdatedNotify(payload: CrmLeadUpdatedPayload): Promise<CrmNotifyResult> {
  try {
    const { toEmails, ccEmails, emails, assignedUserNames } = await resolveCrmNotificationRecipients({
      leadId: payload.lead_id,
      tenantId: payload.tenant_id,
      creatorId: payload.created_by_user_id,
      updaterId: payload.actor_user_id,
      assigneeId: payload.assigned_to,
    });

    const targetTo = toEmails.length > 0 ? toEmails.join(', ') : ccEmails.join(', ');

    if (!targetTo) {
      return { success: true, sentCount: 0, emails: [] };
    }

    const fromEmail = await getActiveSenderEmail();

    // Resolve updater & assignee names
    let actorName = 'CRM User';
    let assigneeName = assignedUserNames.length > 0 ? assignedUserNames.join(', ') : 'Unassigned';

    const lookupIds = [payload.actor_user_id].filter(Boolean) as string[];
    if (lookupIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', lookupIds);

      for (const p of profs || []) {
        if (p.id === payload.actor_user_id) actorName = p.full_name || p.email;
      }
    }

    const subject = `[Cybaem CRM] ✏️ Lead Details Updated: ${payload.business_name}`;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://fasttrack.cybaemtech.com';
    const leadLink = `${origin}/leads?highlight=${payload.lead_id}`;

    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0284c7;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#bae6fd;font-weight:700;">CYBAEM CRM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">Lead Details Updated</h2>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#bae6fd;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Details Sync
              </div>
            </td>
          </tr>
        </table>

        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            The details of lead <strong>${payload.business_name}</strong> have been updated by <strong>${actorName}</strong>.
          </p>

          ${payload.remarks ? `<div style="background:#f1f5f9;border-left:4px solid #0284c7;padding:12px 16px;border-radius:0 6px 6px 0;margin:16px 0;font-size:13px;color:#334155;"><strong>Latest Remarks:</strong> ${payload.remarks}</div>` : ''}

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${leadLink}" style="background:#0284c7;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">View Lead in CRM</a>
          </div>

          <div style="margin-top:28px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">SUMMARY DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:140px;font-weight:600;border-bottom:1px solid #e2e8f0;">Business Name</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.business_name}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Contact Person</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.contact_person || 'N/A'}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">City</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.city || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Assigned To</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;background:#ffffff;">${assigneeName}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await sendEmail({
      to: targetTo,
      cc: ccEmails,
      subject,
      html,
      from: fromEmail,
      reply_to: 'sales@cybaemtech.com',
      sender_name: 'Cybaem Tech Pvt. Ltd.',
      allow_alias_from: true,
      system_email: true,
      email_type: 'lead_update_notification',
      module_source: 'crm',
    });

    return {
      success: result.success,
      sentCount: result.success ? emails.length : 0,
      emails,
      error: result.message || result.error,
    };
  } catch (err: any) {
    console.error('[crmNotify] Lead update notification error:', err);
    return { success: false, sentCount: 0, emails: [], error: err?.message || String(err) };
  }
}
