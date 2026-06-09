// ITSM Notification Dispatcher
// Input: { event_key, ticket_id?, visit_id?, actor_user_id?, extra? }
// Resolves stakeholders per routing matrix, renders the template,
// sends emails via send-notification-email, writes in-app notifications, logs everything.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STATIC_CC = ['support@cybaemtech.com'];

interface InvokePayload {
  event_key: string;
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, string>;
}

function render(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body = await req.json() as InvokePayload;
    if (!body?.event_key) throw new Error('event_key required');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Load ticket (if any)
    let ticket: any = null;
    let visit: any = null;
    let tenantId: string | null = null;

    if (body.ticket_id) {
      const { data } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('id', body.ticket_id)
        .maybeSingle();
      ticket = data;
      tenantId = ticket?.tenant_id ?? null;
    }
    if (body.visit_id) {
      const { data } = await supabase
        .from('field_service_visits')
        .select('*')
        .eq('id', body.visit_id)
        .maybeSingle();
      visit = data;
      tenantId = tenantId || visit?.tenant_id || null;
    }

    // Build variable bag
    const vars: Record<string, string> = {
      TicketNo: ticket?.ticket_number || '',
      Subject: ticket?.subject || '',
      Priority: ticket?.priority || '',
      Status: ticket?.status || '',
      Resolution: ticket?.resolution_notes || '',
      ResponseDue: ticket?.response_due_at ? new Date(ticket.response_due_at).toLocaleString() : '',
      ResolveDue: ticket?.resolution_due_at ? new Date(ticket.resolution_due_at).toLocaleString() : (ticket?.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : ''),
      SLA: ticket?.sla_hours ? `${ticket.sla_hours}h` : '',
      VisitDate: visit?.visit_date || '',
      Location: visit?.location || '',
      Purpose: visit?.visit_title || visit?.visit_type || '',
      CheckInTime: visit?.check_in_time ? new Date(visit.check_in_time).toLocaleString() : '',
      CheckOutTime: visit?.check_out_time ? new Date(visit.check_out_time).toLocaleString() : '',
      Summary: '',
      MOM: '',
      ClientName: '',
      EngineerName: '',
      TicketLink: ticket ? `https://nova.cybaemtech.com/itsm/support/tickets/${ticket.id}` : '',
      PortalLink: 'https://nova.cybaemtech.com/support-portal',
      ...(body.extra || {}),
    };

    // Resolve client + engineer names
    if (ticket?.client_id) {
      const { data: c } = await supabase.from('clients').select('name,email,company_name').eq('id', ticket.client_id).maybeSingle();
      if (c) vars.ClientName = c.name || c.company_name || '';
    }
    if (ticket?.assigned_to) {
      const { data: e } = await supabase.from('profiles').select('full_name,email').eq('id', ticket.assigned_to).maybeSingle();
      if (e) vars.EngineerName = e.full_name || '';
    }

    // Load template (tenant override -> global)
    let tpl: any = null;
    if (tenantId) {
      const { data } = await supabase.from('itsm_email_templates')
        .select('*').eq('tenant_id', tenantId).eq('event_key', body.event_key).maybeSingle();
      tpl = data;
    }
    if (!tpl) {
      const { data } = await supabase.from('itsm_email_templates')
        .select('*').is('tenant_id', null).eq('event_key', body.event_key).maybeSingle();
      tpl = data;
    }
    if (!tpl || tpl.enabled === false) {
      return new Response(JSON.stringify({ skipped: 'no template' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const subject = render(tpl.subject, vars);
    const html = render(tpl.html_body, vars);

    // Load routing (tenant override -> global)
    let routing: any[] = [];
    if (tenantId) {
      const { data } = await supabase.from('itsm_notification_routing')
        .select('*').eq('tenant_id', tenantId).eq('event_key', body.event_key).eq('enabled', true);
      routing = data || [];
    }
    if (routing.length === 0) {
      const { data } = await supabase.from('itsm_notification_routing')
        .select('*').is('tenant_id', null).eq('event_key', body.event_key).eq('enabled', true);
      routing = data || [];
    }

    // Resolve recipients per role
    const emailRecipients = new Map<string, { user_id?: string; role: string }>();
    const inappRecipients = new Map<string, { role: string }>();

    const addEmail = (email: string | null | undefined, role: string, user_id?: string) => {
      if (!email) return;
      const key = email.trim().toLowerCase();
      if (!key.includes('@')) return;
      if (!emailRecipients.has(key)) emailRecipients.set(key, { user_id, role });
    };
    const addInapp = (uid: string | null | undefined, role: string) => {
      if (!uid) return;
      if (!inappRecipients.has(uid)) inappRecipients.set(uid, { role });
    };

    // Collect engineer ids from assignees junction
    let assigneeIds: string[] = [];
    if (ticket?.id) {
      const { data } = await supabase.from('support_ticket_assignees').select('user_id').eq('ticket_id', ticket.id);
      assigneeIds = (data || []).map(r => r.user_id);
    }
    if (ticket?.assigned_to && !assigneeIds.includes(ticket.assigned_to)) assigneeIds.push(ticket.assigned_to);

    // Helper: fetch profile by ids
    const fetchProfiles = async (ids: string[]) => {
      if (!ids.length) return [] as any[];
      const { data } = await supabase.from('profiles').select('id,email,full_name').in('id', ids);
      return data || [];
    };

    const fetchUsersByRoles = async (roles: string[]): Promise<string[]> => {
      const { data } = await supabase.from('user_roles').select('user_id').in('role', roles as any);
      const ids = (data || []).map(r => r.user_id);
      // limit to tenant
      if (!tenantId || !ids.length) return ids;
      const { data: profs } = await supabase.from('profiles').select('id').in('id', ids).eq('tenant_id', tenantId);
      return (profs || []).map(p => p.id);
    };

    for (const row of routing) {
      const role = row.recipient_role as string;
      const ch = row.channel as string;

      if (role === 'client') {
        if (ticket?.client_id) {
          const { data: c } = await supabase.from('clients').select('email').eq('id', ticket.client_id).maybeSingle();
          if (ch === 'email') addEmail(c?.email, role);
        }
      } else if (role === 'requester') {
        if (ch === 'email') addEmail(ticket?.contact_person_email, role);
        if (ticket?.requester_user_id) {
          const profs = await fetchProfiles([ticket.requester_user_id]);
          if (ch === 'email' && profs[0]) addEmail(profs[0].email, role, profs[0].id);
          if (ch === 'inapp') addInapp(ticket.requester_user_id, role);
        }
      } else if (role === 'assigned_engineer' || role === 'all_assignees') {
        const profs = await fetchProfiles(assigneeIds);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'company_admin') {
        const ids = await fetchUsersByRoles(['admin','tenant_admin','super_admin']);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'team_lead') {
        const ids = await fetchUsersByRoles(['team_lead','support_team_lead']);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'service_manager') {
        const ids = await fetchUsersByRoles(['service_manager','support_manager','manager']);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'account_manager') {
        if (ticket?.account_manager_id) {
          const profs = await fetchProfiles([ticket.account_manager_id]);
          if (ch === 'email' && profs[0]) addEmail(profs[0].email, role, profs[0].id);
          if (ch === 'inapp') addInapp(ticket.account_manager_id, role);
        }
      } else if (role === 'dept_head') {
        const ids = await fetchUsersByRoles(['dept_head','department_head','head']);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'approver') {
        const ids = await fetchUsersByRoles(['approver','admin','tenant_admin']);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === 'email') addEmail(p.email, role, p.id);
          if (ch === 'inapp') addInapp(p.id, role);
        }
      } else if (role === 'creator' && ticket?.raised_by) {
        const profs = await fetchProfiles([ticket.raised_by]);
        if (ch === 'email' && profs[0]) addEmail(profs[0].email, role, profs[0].id);
        if (ch === 'inapp') addInapp(ticket.raised_by, role);
      }
    }

    // Apply user preferences (off / digest)
    const allUserIds = new Set<string>();
    for (const v of emailRecipients.values()) if (v.user_id) allUserIds.add(v.user_id);
    for (const k of inappRecipients.keys()) allUserIds.add(k);
    if (allUserIds.size) {
      const { data: prefs } = await supabase.from('itsm_notification_preferences')
        .select('user_id,mode').eq('event_key', body.event_key).in('user_id', [...allUserIds]);
      for (const p of (prefs || [])) {
        if (p.mode === 'off' || p.mode === 'digest') {
          for (const [k, v] of emailRecipients) if (v.user_id === p.user_id) emailRecipients.delete(k);
          inappRecipients.delete(p.user_id);
        }
      }
    }

    // Add static CC
    for (const cc of STATIC_CC) addEmail(cc, 'static_cc');

    // Send emails via send-notification-email
    const sendPromises: Promise<any>[] = [];
    const logRows: any[] = [];
    for (const [email, info] of emailRecipients) {
      sendPromises.push(supabase.functions.invoke('send-notification-email', {
        body: {
          event_type: body.event_key,
          user_id: info.user_id || '',
          user_email: email,
          title: subject,
          message: html.replace(/<[^>]+>/g, ' ').slice(0, 500),
          module: 'itsm',
          entity_id: ticket?.id || visit?.id,
          entity_type: ticket ? 'support_ticket' : 'visit',
          details: { CustomHtml: html },
        },
      }).catch(e => ({ error: e?.message })));
      logRows.push({
        tenant_id: tenantId, ticket_id: ticket?.id, visit_id: visit?.id,
        event_key: body.event_key, recipient_email: email, recipient_user_id: info.user_id,
        recipient_role: info.role, channel: 'email', status: 'sent', sent_at: new Date().toISOString(),
      });
    }

    // In-app notifications
    for (const [uid, info] of inappRecipients) {
      // Map to a notification_type that exists in enum; fall back to 'system'
      sendPromises.push(supabase.from('notifications').insert({
        user_id: uid,
        tenant_id: tenantId || '00000000-0000-0000-0000-000000000001',
        notification_type: 'system' as any,
        title: subject,
        message: html.replace(/<[^>]+>/g, ' ').slice(0, 300),
        related_id: ticket?.id || visit?.id,
        related_entity_type: ticket ? 'support_ticket' : 'visit',
        related_entity_id: ticket?.id || visit?.id,
        module_source: 'itsm',
        priority: ticket?.priority || 'normal',
      } as any).then(() => null).catch(e => ({ error: e?.message })));
      logRows.push({
        tenant_id: tenantId, ticket_id: ticket?.id, visit_id: visit?.id,
        event_key: body.event_key, recipient_user_id: uid, recipient_role: info.role,
        channel: 'inapp', status: 'sent', sent_at: new Date().toISOString(),
      });
    }

    await Promise.all(sendPromises);
    if (logRows.length) await supabase.from('itsm_notification_log').insert(logRows);

    return new Response(JSON.stringify({
      ok: true, event: body.event_key,
      email_count: emailRecipients.size, inapp_count: inappRecipients.size,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    console.error('itsm-notify error', e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
