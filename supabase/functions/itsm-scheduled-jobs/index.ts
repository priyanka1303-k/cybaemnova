// ITSM Scheduled Jobs: SLA warnings, escalation, daily/weekly digests.
// Triggered by pg_cron every 15 minutes.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Threshold buckets in minutes (descending).
const THRESHOLDS: { mins: number; event: string }[] = [
  { mins: 1440, event: 'sla.warning_24h' },
  { mins: 720, event: 'sla.warning_12h' },
  { mins: 240, event: 'sla.warning_4h' },
  { mins: 60, event: 'sla.warning_1h' },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  const summary: Record<string, number> = { sla_alerts: 0, breaches: 0 };

  try {
    // Open tickets with a deadline
    const { data: tickets } = await supabase
      .from('support_tickets')
      .select('id, tenant_id, ticket_number, status, sla_deadline, resolution_due_at, sla_breached')
      .not('status', 'in', '(resolved,closed)')
      .or('sla_deadline.not.is.null,resolution_due_at.not.is.null')
      .limit(500);

    const now = Date.now();
    for (const t of (tickets || [])) {
      const due = (t.resolution_due_at || t.sla_deadline) as string | null;
      if (!due) continue;
      const diffMins = Math.floor((new Date(due).getTime() - now) / 60000);

      // Load state row
      const { data: state } = await supabase.from('itsm_sla_alert_state')
        .select('*').eq('ticket_id', t.id).maybeSingle();
      const lastMins = (state?.last_threshold_minutes as number | null) ?? null;
      const breached = !!state?.breach_alerted;

      if (diffMins <= 0 && !breached) {
        // Breach
        await supabase.functions.invoke('itsm-notify', { body: { event_key: 'sla.breached', ticket_id: t.id } });
        await supabase.from('support_tickets').update({ sla_breached: true }).eq('id', t.id);
        await supabase.from('itsm_sla_alert_state').upsert({
          ticket_id: t.id, tenant_id: t.tenant_id, breach_alerted: true,
          last_alert_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        });
        summary.breaches++;
        continue;
      }

      // Find smallest threshold still ahead
      const matched = THRESHOLDS.find(th => diffMins <= th.mins);
      if (matched && (lastMins === null || matched.mins < lastMins)) {
        await supabase.functions.invoke('itsm-notify', { body: { event_key: matched.event, ticket_id: t.id } });
        await supabase.from('itsm_sla_alert_state').upsert({
          ticket_id: t.id, tenant_id: t.tenant_id,
          last_threshold_minutes: matched.mins, last_alert_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        summary.sla_alerts++;
      }
    }

    // Daily/weekly digests at 08:00 UTC (simplified — same time globally)
    const hourUTC = new Date().getUTCHours();
    const minUTC = new Date().getUTCMinutes();
    if (hourUTC === 8 && minUTC < 15) {
      // Daily engineer digest — group their open tickets
      const { data: openByEng } = await supabase
        .from('support_tickets')
        .select('id,ticket_number,subject,priority,assigned_to,tenant_id')
        .not('status', 'in', '(resolved,closed)')
        .not('assigned_to', 'is', null)
        .limit(2000);

      const byEng = new Map<string, any[]>();
      for (const t of (openByEng || [])) {
        if (!t.assigned_to) continue;
        const arr = byEng.get(t.assigned_to) || [];
        arr.push(t);
        byEng.set(t.assigned_to, arr);
      }
      for (const [uid, list] of byEng) {
        const { data: prof } = await supabase.from('profiles').select('email,full_name,tenant_id').eq('id', uid).maybeSingle();
        if (!prof?.email) continue;
        const summaryText = list.slice(0, 30).map(t => `• ${t.ticket_number} — ${t.subject} (${t.priority})`).join('<br/>');
        await supabase.functions.invoke('send-notification-email', { body: {
          event_type: 'digest.engineer_daily',
          user_email: prof.email,
          user_name: prof.full_name,
          title: 'Your daily ticket digest',
          message: `You have ${list.length} open tickets today.`,
          module: 'itsm',
          details: { CustomHtml: `<h2>Your Daily Digest</h2><p>You have <b>${list.length}</b> open tickets today.</p>${summaryText}` },
        }});
        summary.sla_alerts++;
      }
    }

    return new Response(JSON.stringify({ ok: true, ...summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    console.error('itsm-scheduled-jobs error', e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
