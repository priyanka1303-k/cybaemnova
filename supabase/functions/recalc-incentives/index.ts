// Recalculate period incentive records for a tenant.
// Body: { user_id?: string, period_type?: 'monthly'|'quarterly'|'yearly', period_start?: 'YYYY-MM-DD' }
// If omitted, runs for the caller for the current month/quarter/year.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type PeriodType = 'monthly' | 'quarterly' | 'yearly';

function periodBounds(type: PeriodType, anchor: Date): { start: string; end: string } {
  const y = anchor.getUTCFullYear();
  const m = anchor.getUTCMonth();
  let s: Date, e: Date;
  if (type === 'monthly') {
    s = new Date(Date.UTC(y, m, 1));
    e = new Date(Date.UTC(y, m + 1, 0));
  } else if (type === 'quarterly') {
    const qStart = Math.floor(m / 3) * 3;
    s = new Date(Date.UTC(y, qStart, 1));
    e = new Date(Date.UTC(y, qStart + 3, 0));
  } else {
    s = new Date(Date.UTC(y, 0, 1));
    e = new Date(Date.UTC(y, 12, 0));
  }
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(s), end: fmt(e) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth = req.headers.get('Authorization') ?? '';

    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(url, service);
    const { data: profile } = await admin.from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
    const tenantId = profile?.tenant_id;
    if (!tenantId) {
      return new Response(JSON.stringify({ error: 'No tenant' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const targetUserId: string | undefined = body.user_id;
    const periodTypes: PeriodType[] = body.period_type ? [body.period_type] : ['monthly', 'quarterly', 'yearly'];
    const anchor = body.anchor ? new Date(body.anchor) : new Date();

    // Determine which users to recalc
    let userIds: string[] = [];
    if (targetUserId) {
      userIds = [targetUserId];
    } else {
      const { data: profs } = await admin.from('profiles').select('id').eq('tenant_id', tenantId);
      userIds = (profs ?? []).map((p: any) => p.id);
    }

    const results: any[] = [];
    for (const uid of userIds) {
      for (const pt of periodTypes) {
        const { start, end } = periodBounds(pt, anchor);
        const { data, error } = await admin.rpc('recalculate_period_incentives', {
          _tenant_id: tenantId,
          _user_id: uid,
          _period_type: pt,
          _period_start: start,
          _period_end: end,
        });
        results.push({ user_id: uid, period_type: pt, start, end, record_id: data, error: error?.message });
      }
      await admin.rpc('refresh_incentive_wallet', { _tenant_id: tenantId, _user_id: uid });
    }

    return new Response(JSON.stringify({ ok: true, count: results.length, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
