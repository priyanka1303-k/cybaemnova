import { supabase } from '@/integrations/supabase/client';

export type ItsmEventKey =
  | 'ticket.created' | 'ticket.assigned' | 'ticket.accepted'
  | 'ticket.status_changed' | 'ticket.client_response' | 'ticket.engineer_update'
  | 'ticket.resolved' | 'ticket.closed' | 'ticket.reopened' | 'ticket.escalated'
  | 'visit.scheduled' | 'visit.checked_in' | 'visit.checked_out'
  | 'sla.warning_24h' | 'sla.warning_12h' | 'sla.warning_4h' | 'sla.warning_1h' | 'sla.breached'
  | 'approval.requested';

/**
 * Fire ITSM event notification (email + in-app) directly from the application client.
 * Guarantees recipient resolution (assigned engineers, raiser, client, contact person),
 * explicit CC to support@cybaemtech.com, and assigner sender attribution ("Priyanka K (IT Support)").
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
      if (prof?.full_name && !prof.full_name.toLowerCase().includes('sujay')) {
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
        // Fallback to it_tickets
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

        // Also fetch from junction assignees tables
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
            if (p.email) toEmails.add(p.email);
            if (p.full_name && p.id !== ticket.raised_by) {
              if (!assigneeNames.includes(p.full_name)) assigneeNames.push(p.full_name);
            }
          });
        }

        if (ticket.contact_person_email) toEmails.add(ticket.contact_person_email);
        if (ticket.client?.email) toEmails.add(ticket.client.email);

        // Remove support@cybaemtech.com from TO so it is exclusively in CC
        toEmails.delete('support@cybaemtech.com');

        const recipientList = Array.from(toEmails);
        // If TO list is empty, default to actorEmail or support email so email is delivered
        if (recipientList.length === 0) {
          recipientList.push(actorEmail || 'support@cybaemtech.com');
        }

        const formattedAssigneeStr = assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Unassigned';
        const ticketNum = ticket.ticket_number || `TKT-${ticket.id.slice(0, 6)}`;

        const eventLabelMap: Record<string, string> = {
          'ticket.created': 'New Ticket Created',
          'ticket.assigned': `Ticket Assigned to ${formattedAssigneeStr}`,
          'ticket.status_changed': `Ticket Status Updated (${ticket.status})`,
          'ticket.resolved': 'Ticket Resolved',
          'ticket.closed': 'Ticket Closed',
        };

        const eventTitle = eventLabelMap[payload.event_key] || `Ticket Notification (${payload.event_key})`;
        const subject = `[Nova ITSM] ${ticketNum} ${eventTitle} by ${actorName}`;

        const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);border-top:6px solid #7c3aed;">
    <div style="background:#7c3aed;padding:24px;color:#ffffff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nova ITSM • Support & Service Desk</p>
      <h2 style="margin:8px 0 0;font-size:22px;font-weight:700;">${eventTitle}</h2>
      <p style="margin:4px 0 0;font-size:14px;opacity:0.95;">Ticket ${ticketNum} • <span style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:4px;text-transform:uppercase;font-size:11px;">${ticket.priority || 'medium'} Priority</span></p>
    </div>

    <div style="padding:28px;">
      <div style="background:#f1f5f9;border-left:4px solid #7c3aed;padding:14px 18px;border-radius:0 8px 8px 0;margin-bottom:24px;">
        <p style="margin:0;font-size:15px;color:#1e293b;font-weight:600;">
          Ticket <strong>${ticketNum}</strong> has been updated by <strong>${actorName}</strong> &lt;${actorEmail}&gt;.
        </p>
        <p style="margin:6px 0 0;font-size:13px;color:#475569;">Assigned Engineer(s): <strong>${formattedAssigneeStr}</strong></p>
      </div>

      <div style="margin-bottom:20px;">
        <h3 style="margin:0 0 8px;font-size:16px;color:#0f172a;">${ticket.subject || 'No Subject'}</h3>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">${ticket.description || 'No description provided.'}</p>
      </div>

      <div style="border-top:1px solid #e2e8f0;padding-top:16px;margin-top:24px;font-size:13px;color:#64748b;">
        <span><strong>Status:</strong> ${ticket.status || 'open'}</span> &nbsp;|&nbsp; 
        <span><strong>Priority:</strong> ${ticket.priority || 'medium'}</span> &nbsp;|&nbsp; 
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>
  </div>
</body>
</html>`;

        // Dispatch email with support@cybaemtech.com explicitly in CC and clean assigner name
        await supabase.functions.invoke('send-email', {
          body: {
            to: recipientList.join(', '),
            cc: ['support@cybaemtech.com'],
            from: 'support@cybaemtech.com',
            sender_name: cleanSenderName,
            reply_to: actorEmail,
            allow_alias_from: true,
            system_email: true,
            subject,
            html,
            email_type: 'itsm_notification',
            notification_type: payload.event_key,
            module_source: 'itsm',
          },
        });
      }
    }

    // Fire in-app cloud notification as well
    supabase.functions.invoke('itsm-notify', { body: payload }).catch(() => {});
  } catch (err) {
    console.error('[itsm-notify] client dispatch error:', err);
  }
};
