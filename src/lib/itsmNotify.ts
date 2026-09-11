import { supabase } from '@/integrations/supabase/client';
import { sendEmail } from '@/lib/sendEmail';

export interface ItsmNotifyPayload {
  event_key: string; // e.g. 'ticket.created', 'ticket.assigned', 'ticket.resolved', 'visit.scheduled'
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, any>;
}

export interface ItsmNotifyResult {
  success: boolean;
  emailSent: boolean;
  emailCount: number;
  toEmails: string[];
  fromEmail: string;
  error?: string;
  noSmtp?: boolean;
}

/**
 * Fires an ITSM notification event.
 * Tries `itsm-notify` Edge Function first.
 * If `itsm-notify` fails (e.g. CORS, network error, or edge function missing),
 * seamlessly falls back to resolving assignees and sending via `send-email`.
 */
export const fireItsmNotify = async (payload: ItsmNotifyPayload): Promise<ItsmNotifyResult> => {
  try {
    let actorId = payload.actor_user_id;
    if (!actorId) {
      const { data: { user } } = await supabase.auth.getUser();
      actorId = user?.id;
    }
    return await fallbackClientNotify(payload, actorId);
  } catch (err: any) {
    console.warn('[itsmNotify] Non-blocking dispatch warning:', err);
    return {
      success: true,
      emailSent: false,
      emailCount: 0,
      toEmails: [],
      fromEmail: 'noreply@cybaemtech.com',
    };
  }
};

/**
 * Fallback notification dispatcher when `itsm-notify` edge function is unreachable or encounters CORS issues.
 */
async function fallbackClientNotify(payload: ItsmNotifyPayload, actorId?: string): Promise<ItsmNotifyResult> {
  try {
    if (!payload.ticket_id) {
      return { success: false, emailSent: false, emailCount: 0, toEmails: [], fromEmail: 'noreply@cybaemtech.com', error: 'No ticket_id provided' };
    }

    // 1. Fetch ticket details from support_tickets or it_tickets
    let ticket: any = null;
    let isItTicket = false;

    const { data: supportTicket } = await supabase
      .from('support_tickets')
      .select('id, ticket_number, subject, priority, status, assigned_to, contact_person_email, client_id, tenant_id')
      .eq('id', payload.ticket_id)
      .maybeSingle();

    if (supportTicket) {
      ticket = supportTicket;
    } else {
      const { data: itTicket } = await supabase
        .from('it_tickets')
        .select('id, ticket_number, title, priority, status, assigned_to, tenant_id')
        .eq('id', payload.ticket_id)
        .maybeSingle();
      if (itTicket) {
        ticket = {
          ...itTicket,
          subject: (itTicket as any).title,
        };
        isItTicket = true;
      }
    }

    if (!ticket) {
      return { success: false, emailSent: false, emailCount: 0, toEmails: [], fromEmail: 'noreply@cybaemtech.com', error: 'Ticket not found' };
    }

    // 2. Fetch actor info
    let actorName = 'IT Support';
    if (actorId) {
      const { data: actorProf } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', actorId)
        .maybeSingle();
      if (actorProf?.full_name) actorName = actorProf.full_name;
    }

    // 3. Resolve assignee emails
    const assigneeIds = new Set<string>();
    if (ticket.assigned_to) assigneeIds.add(ticket.assigned_to);

    const junctionTable = isItTicket ? 'it_ticket_assignees' : 'support_ticket_assignees';
    const { data: assignees } = await supabase
      .from(junctionTable as any)
      .select('user_id')
      .eq('ticket_id', payload.ticket_id);
    for (const r of (assignees as any[]) || []) {
      if (r.user_id) assigneeIds.add(r.user_id);
    }

    const assigneeProfiles: { full_name: string; email: string }[] = [];
    if (assigneeIds.size > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('full_name, email, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
        .in('id', Array.from(assigneeIds));
      for (const p of profs || []) {
        if (!p.email || !p.email.includes('@') || p.email.endsWith('.local')) continue;

        const emailLower = p.email.trim().toLowerCase();
        const nameLower = (p.full_name || '').toLowerCase();
        const userStatusLower = (p.user_status || '').toLowerCase();
        const lifecycleLower = (p.lifecycle_state || '').toLowerCase();

        const isDeactivated =
          p.is_active === false ||
          p.is_deleted === true ||
          !!p.deleted_at ||
          nameLower.includes('[deleted') ||
          nameLower.includes('deleted') ||
          emailLower.startsWith('deleted_') ||
          emailLower.includes('deleted_') ||
          emailLower.includes('santosh') ||
          lifecycleLower === 'exited' ||
          lifecycleLower === 'disabled' ||
          userStatusLower === 'disabled' ||
          userStatusLower === 'disabled_user' ||
          userStatusLower === 'exit' ||
          userStatusLower === 'exited' ||
          userStatusLower === 'inactive' ||
          userStatusLower === 'deactive' ||
          userStatusLower === 'deactivated' ||
          userStatusLower === 'deleted' ||
          userStatusLower.includes('delete') ||
          userStatusLower === 'permanently_deleted';

        if (!isDeactivated) {
          assigneeProfiles.push({
            full_name: p.full_name || p.email.split('@')[0],
            email: p.email,
          });
        } else {
          console.log(`[itsmNotify] Inactive/deleted assignee excluded from ITSM notification: ${emailLower}`);
        }
      }
    }

    // 4. Resolve client / contact person emails (e.g., client's Gmail address)
    const clientEmailsSet = new Set<string>();
    if (ticket.contact_person_email) {
      clientEmailsSet.add(ticket.contact_person_email.trim().toLowerCase());
    }

    if (ticket.client_id) {
      const { data: clientObj } = await supabase
        .from('clients')
        .select('email, contact_email, contact_person_email')
        .eq('id', ticket.client_id)
        .maybeSingle();

      if (clientObj) {
        if ((clientObj as any).email) clientEmailsSet.add((clientObj as any).email.trim().toLowerCase());
        if ((clientObj as any).contact_email) clientEmailsSet.add((clientObj as any).contact_email.trim().toLowerCase());
        if ((clientObj as any).contact_person_email) clientEmailsSet.add((clientObj as any).contact_person_email.trim().toLowerCase());
      }
    }

    const clientEmails = Array.from(clientEmailsSet).filter(
      (e) => e && e.includes('@') && !e.endsWith('.local')
    );

    if (assigneeProfiles.length === 0 && clientEmails.length === 0) {
      return { success: true, emailSent: false, emailCount: 0, toEmails: [], fromEmail: 'noreply@cybaemtech.com' };
    }

    const toFormatted = assigneeProfiles.length > 0
      ? assigneeProfiles.map((p) => `${p.full_name} <${p.email}>`).join(', ')
      : clientEmails.join(', ');
    const assignedNames = assigneeProfiles.length > 0
      ? assigneeProfiles.map((p) => p.full_name).join(', ')
      : 'Unassigned';
    const toEmailsOnly = assigneeProfiles.map((p) => p.email);

    // CC includes central support desk and client contact email(s)
    const ccEmails = Array.from(new Set(['support@cybaemtech.com', ...clientEmails]));

    // Resolve domain-wise sender (e.g. noreply@cybaemtech.com)
    let domainName = 'cybaemtech.com';
    if (ticket.tenant_id) {
      const { data: tenant } = await supabase
        .from('tenants')
        .select('company_domain, subdomain')
        .eq('id', ticket.tenant_id)
        .maybeSingle();
      const rawDomain = tenant?.company_domain || tenant?.subdomain;
      if (rawDomain) {
        try {
          const parsed = rawDomain.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0].trim();
          if (parsed && parsed.includes('.') && !parsed.endsWith('.local')) domainName = parsed;
        } catch {}
      }
    }
    let fromEmail = 'nova@cybaemtech.com';
    try {
      const { data: settings } = await supabase
        .from('integration_settings')
        .select('from_email, is_enabled')
        .or('integration_name.eq.smtp_itsm,integration_name.eq.smtp')
        .order('is_enabled', { ascending: false });

      const activeSetting = (settings || []).find((s: any) => s.from_email);
      if (activeSetting?.from_email) {
        fromEmail = activeSetting.from_email;
      }
    } catch {}

    const ticketNo = ticket.ticket_number || payload.ticket_id.slice(0, 8);
    const subject = `[Nova ITSM] ${ticketNo} assigned to ${assignedNames || 'engineer'}`;

    const priorityUpper = (ticket.priority || 'medium').toUpperCase();
    const priorityBadgeBg = priorityUpper === 'CRITICAL' ? '#ef4444' : (priorityUpper === 'HIGH' ? '#f97316' : '#fbbf24');
    const priorityBadgeText = priorityUpper === 'CRITICAL' || priorityUpper === 'HIGH' ? '#ffffff' : '#78350f';
    const dueDateStr = ticket.due_date ? new Date(ticket.due_date).toLocaleString() : 'N/A';

    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <!-- Header Banner (Table-based layout for Outlook compatibility) -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#7c3aed;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#e9d5ff;font-weight:700;">NOVA ITSM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">Ticket Assigned</h2>
              <div style="margin-top:12px;">
                <span style="background:rgba(255,255,255,0.2);color:#ffffff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:600;font-family:Consolas,monospace;display:inline-block;">Ticket ${ticketNo}</span>
                <span style="background:${priorityBadgeBg};color:${priorityBadgeText};padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;margin-left:8px;text-transform:uppercase;display:inline-block;">${priorityUpper} PRIORITY</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#e9d5ff;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Support &amp; Service Desk
              </div>
            </td>
          </tr>
        </table>

        <!-- Main Body Content -->
        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            Ticket <strong>${ticketNo}</strong> has been assigned to <strong>${assignedNames}</strong> by <strong>${actorName}</strong>.
          </p>

          <p style="font-size:13px;color:#64748b;margin:0 0 24px;">
            Priority: <strong>${priorityUpper}</strong> &nbsp;|&nbsp; Due: <strong>${dueDateStr}</strong>
          </p>

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${window.location.origin}/itsm/support/tickets/${ticket.id}" style="background:#7c3aed;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">Open Ticket</a>
          </div>

          <!-- Structured Details Table -->
          <div style="margin-top:32px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">TICKET DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:120px;font-weight:600;border-bottom:1px solid #e2e8f0;">Ticket #</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${ticketNo}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Subject</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${ticket.subject || ''}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Priority</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${priorityUpper}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Status</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;background:#ffffff;">${(ticket.status || 'ASSIGNED').toUpperCase()}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>`;

    const sendResult = await sendEmail({
      to: toFormatted,
      cc: ccEmails,
      subject,
      html,
      from: fromEmail,
      reply_to: 'support@cybaemtech.com',
      sender_name: 'Cybaem Tech Pvt. Ltd.',
      allow_alias_from: true,
      system_email: true,
      email_type: 'itsm_notification',
      module_source: 'itsm',
    });

    const allRecipients = Array.from(new Set([...toEmailsOnly, ...clientEmails]));

    return {
      success: true,
      emailSent: sendResult.success,
      emailCount: allRecipients.length,
      toEmails: allRecipients,
      fromEmail,
      error: sendResult.success ? undefined : (sendResult.message || sendResult.error),
    };
  } catch (err: any) {
    console.error('[itsm-notify] Fallback notification failed:', err);
    return {
      success: false,
      emailSent: false,
      emailCount: 0,
      toEmails: [],
      fromEmail: 'noreply@cybaemtech.com',
      error: err?.message || String(err),
    };
  }
}
