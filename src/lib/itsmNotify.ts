import { supabase } from '@/integrations/supabase/client';

export type ItsmEventKey =
  | 'ticket.created' | 'ticket.assigned' | 'ticket.accepted'
  | 'ticket.status_changed' | 'ticket.client_response' | 'ticket.engineer_update'
  | 'ticket.resolved' | 'ticket.closed' | 'ticket.reopened' | 'ticket.escalated'
  | 'visit.scheduled' | 'visit.checked_in' | 'visit.checked_out'
  | 'sla.warning_24h' | 'sla.warning_12h' | 'sla.warning_4h' | 'sla.warning_1h' | 'sla.breached'
  | 'approval.requested';

/**
 * Fire ITSM event notification email directly with purple email template format,
 * explicit CC: support@cybaemtech.com, and assigner display name ("Priyanka K (IT Support)").
 */
export const fireItsmNotify = async (payload: {
  event_key: ItsmEventKey;
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, string>;
}) => {
  try {
    // 1. Fetch current logged-in user profile (actor)
    let actorName = 'IT Support';
    let actorEmail = 'support@cybaemtech.com';
    const { data: { user } } = await supabase.auth.getUser();
    const actorId = payload.actor_user_id || user?.id;

    if (actorId) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', actorId)
        .maybeSingle();
      if (prof?.full_name) {
        actorName = prof.full_name;
      }
      if (prof?.email) {
        actorEmail = prof.email;
      }
    }

    const cleanSenderName = actorName.includes('IT Support') ? actorName : `${actorName} (IT Support)`;

    // 2. Resolve ticket details if ticket_id is provided
    if (payload.ticket_id) {
      // Query support_tickets first
      let ticket: any = null;
      const { data: suppTicket } = await supabase
        .from('support_tickets')
        .select('*, client:clients(business_name, email)')
        .eq('id', payload.ticket_id)
        .maybeSingle();

      if (suppTicket) {
        ticket = suppTicket;
      } else {
        const { data: itTicket } = await supabase
          .from('it_tickets')
          .select('*, client:clients(business_name, email)')
          .eq('id', payload.ticket_id)
          .maybeSingle();
        if (itTicket) ticket = itTicket;
      }

      if (ticket) {
        const toEmails = new Set<string>();
        const assigneeNames: string[] = [];
        const userIdsToFetch = new Set<string>();

        if (ticket.assigned_to) userIdsToFetch.add(ticket.assigned_to);
        if (ticket.raised_by) userIdsToFetch.add(ticket.raised_by);

        // Fetch junction assignees
        const [suppAssignees, itAssignees] = await Promise.all([
          supabase.from('support_ticket_assignees').select('user_id').eq('ticket_id', ticket.id),
          supabase.from('it_ticket_assignees').select('user_id').eq('ticket_id', ticket.id),
        ]);

        (suppAssignees.data || []).forEach((r: any) => userIdsToFetch.add(r.user_id));
        (itAssignees.data || []).forEach((r: any) => userIdsToFetch.add(r.user_id));

        if (userIdsToFetch.size > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, email, full_name')
            .in('id', Array.from(userIdsToFetch));

          (profiles || []).forEach((p: any) => {
            if (p.email && p.email.includes('@')) toEmails.add(p.email.trim());
            if (p.full_name) {
              if (!assigneeNames.includes(p.full_name)) assigneeNames.push(p.full_name);
            }
          });
        }

        if (ticket.contact_person_email) toEmails.add(ticket.contact_person_email);
        if (ticket.client?.email) toEmails.add(ticket.client.email);

        // Remove support@cybaemtech.com from TO so it is strictly in CC
        toEmails.delete('support@cybaemtech.com');

        const recipientList = Array.from(toEmails).filter((e) => e && e.trim().includes('@'));
        if (recipientList.length === 0) {
          if (actorEmail && actorEmail.includes('@') && actorEmail !== 'support@cybaemtech.com') {
            recipientList.push(actorEmail);
          } else {
            recipientList.push('support@cybaemtech.com');
          }
        }

        const formattedAssigneeStr = assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Unassigned';
        const ticketNum = ticket.ticket_number || `TKT-${ticket.id.slice(0, 6)}`;
        const priorityUpper = (ticket.priority || 'medium').toUpperCase();

        const eventLabelMap: Record<string, string> = {
          'ticket.created': 'New Ticket Created',
          'ticket.assigned': `Ticket Assigned to ${formattedAssigneeStr}`,
          'ticket.status_changed': `Ticket Status Updated (${ticket.status})`,
          'ticket.resolved': 'Ticket Resolved',
          'ticket.closed': 'Ticket Closed',
        };

        const eventTitle = eventLabelMap[payload.event_key] || `Ticket Notification (${payload.event_key})`;

        let subject = `[Nova ITSM] Ticket ${ticketNum}: ${ticket.subject || 'Notification'}`;
        let mainMessageText = `Ticket <strong>${ticketNum}</strong> (${ticket.subject || 'No Subject'}) has been updated by <strong>${actorName}</strong>.`;

        if (payload.event_key === 'ticket.created') {
          subject = `[Nova ITSM] New Ticket ${ticketNum}: ${ticket.subject || 'No Subject'} (Assigned to ${formattedAssigneeStr})`;
          mainMessageText = `Ticket <strong>${ticketNum}</strong> has been created and assigned to <strong>${formattedAssigneeStr}</strong> by <strong>${actorName}</strong>.`;
        } else if (payload.event_key === 'ticket.assigned') {
          subject = `[Nova ITSM] Ticket ${ticketNum} assigned to ${formattedAssigneeStr} by ${actorName}`;
          mainMessageText = `Ticket <strong>${ticketNum}</strong> has been assigned to <strong>${formattedAssigneeStr}</strong> by <strong>${actorName}</strong> &lt;<a href="mailto:${actorEmail}" style="color:#7c3aed;text-decoration:none;">${actorEmail}</a>&gt;.`;
        } else if (payload.event_key === 'ticket.status_changed') {
          subject = `[Nova ITSM] Ticket ${ticketNum} status updated to ${ticket.status}`;
          mainMessageText = `Ticket <strong>${ticketNum}</strong> status has been updated to <strong>${ticket.status}</strong> by <strong>${actorName}</strong>.`;
        } else if (payload.event_key === 'ticket.resolved') {
          subject = `[Nova ITSM] Ticket ${ticketNum} Resolved`;
          mainMessageText = `Ticket <strong>${ticketNum}</strong> has been marked as <strong>Resolved</strong> by <strong>${actorName}</strong>.`;
        }

        const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Segoe UI,Arial,sans-serif;background:#f3f4f6;padding:20px;color:#111827;margin:0;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
    
    <!-- Purple Header Banner -->
    <div style="background:#7c3aed;padding:24px 32px;color:#ffffff;">
      <table width="100%" border="0" cellPadding="0" cellSpacing="0">
        <tr>
          <td style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#ddd6fe;">NOVA ITSM</td>
          <td style="text-align:right;font-size:12px;color:#ddd6fe;">Support & Service Desk</td>
        </tr>
      </table>
      <h1 style="margin:16px 0 6px;font-size:24px;font-weight:700;color:#ffffff;">${eventTitle}</h1>
      <div style="font-size:13px;color:#e9d5ff;">
        Ticket <strong>${ticketNum}</strong> &nbsp;|&nbsp; 
        <span style="background:#f59e0b;color:#ffffff;padding:2px 8px;border-radius:4px;font-weight:700;font-size:11px;letter-spacing:0.5px;">${priorityUpper} PRIORITY</span>
      </div>
    </div>

    <!-- Main Content Area -->
    <div style="padding:32px 32px 24px;">
      <p style="font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 20px;font-weight:600;">
        ${mainMessageText}
      </p>

      <!-- Ticket Details Card -->
      <div style="background:#faf5ff;border:1px solid #e9d5ff;border-radius:8px;padding:20px;margin-bottom:24px;">
        <h2 style="margin:0 0 8px;font-size:18px;color:#6b21a8;">Ticket Details</h2>
        <p style="margin:0 0 10px;font-size:14px;color:#374151;line-height:1.5;">
          Ticket <strong>${ticketNum}</strong> (${ticket.subject || 'No Subject'}) — Assigned to <strong>${formattedAssigneeStr}</strong>.
        </p>
        <div style="font-size:13px;color:#6b7280;line-height:1.6;">
          <strong>Priority:</strong> ${ticket.priority || 'medium'} &nbsp;|&nbsp; 
          <strong>Due:</strong> ${ticket.due_date ? new Date(ticket.due_date).toLocaleString() : 'N/A'}
        </div>
        ${ticket.description ? `<p style="margin:12px 0 0;padding-top:12px;border-top:1px solid #f3e8ff;font-size:13px;color:#4b5563;line-height:1.5;">${ticket.description}</p>` : ''}
      </div>

      <!-- CC & Support Desk Footer -->
      <div style="border-top:1px solid #e5e7eb;padding-top:16px;font-size:12px;color:#6b7280;display:flex;justify-content:space-between;align-items:center;">
        <span><strong>Action by:</strong> ${actorName}</span>
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>

  </div>
</body>
</html>`;

        // Dispatch email with nova@cybaemtech.com fallback and support@cybaemtech.com explicitly in CC
        await supabase.functions.invoke('send-email', {
          body: {
            to: recipientList.join(', '),
            cc: ['support@cybaemtech.com'],
            from: actorEmail || 'nova@cybaemtech.com',
            sender_name: actorName,
            reply_to: actorEmail || 'nova@cybaemtech.com',
            allow_alias_from: true,
            system_email: true,
            subject,
            html,
            email_type: 'itsm_notification',
            notification_type: payload.event_key,
            module_source: 'itsm',
          },
        });

        // Insert in-app notification logs directly to database
        if (userIdsToFetch.size > 0) {
          const logRows = Array.from(userIdsToFetch).map((uid) => ({
            event_key: payload.event_key,
            ticket_id: payload.ticket_id,
            user_id: uid,
            channel: 'inapp',
            status: 'sent',
            sent_at: new Date().toISOString(),
          }));
          try {
            await supabase.from('itsm_notification_log' as any).insert(logRows);
          } catch (e) {
            console.warn('[itsm-notify] log insert warning:', e);
          }
        }
      }
    }
  } catch (err) {
    console.error('[itsm-notify] client dispatch error:', err);
  }
};
