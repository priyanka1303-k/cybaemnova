// Scans AMC contracts expiring within their renewal_reminder_days window
// and creates pending amc_renewals + dashboard alerts. Idempotent per contract.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const today = new Date();
    const horizon = new Date();
    horizon.setDate(today.getDate() + 90); // widest reminder window scan

    const { data: contracts, error } = await supabase
      .from('amc_contracts')
      .select('id, tenant_id, contract_number, title, client_id, end_date, contract_value, renewal_reminder_days, auto_renew, status')
      .is('deleted_at', null)
      .in('status', ['active', 'expiring_soon'])
      .gte('end_date', today.toISOString().slice(0, 10))
      .lte('end_date', horizon.toISOString().slice(0, 10));

    if (error) throw error;

    let created = 0;
    let skipped = 0;

    for (const c of contracts || []) {
      const reminderDays = c.renewal_reminder_days ?? 30;
      const endDate = new Date(c.end_date);
      const daysToExpiry = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (daysToExpiry > reminderDays) { skipped++; continue; }

      // Check if a pending renewal already exists for this contract (unique constraint helps)
      const { data: existing } = await supabase
        .from('amc_renewals')
        .select('id')
        .eq('original_contract_id', c.id)
        .eq('status', 'pending')
        .maybeSingle();

      if (existing) { skipped++; continue; }

      const proposedStart = new Date(c.end_date);
      proposedStart.setDate(proposedStart.getDate() + 1);
      const proposedEnd = new Date(proposedStart);
      proposedEnd.setFullYear(proposedEnd.getFullYear() + 1);

      const { error: insErr } = await supabase.from('amc_renewals').insert({
        tenant_id: c.tenant_id,
        original_contract_id: c.id,
        client_id: c.client_id,
        status: 'pending',
        renewal_type: c.auto_renew ? 'auto' : 'standard',
        proposed_value: c.contract_value,
        proposed_start_date: proposedStart.toISOString().slice(0, 10),
        proposed_end_date: proposedEnd.toISOString().slice(0, 10),
        notes: `Auto-generated renewal proposal — contract ${c.contract_number} expires in ${daysToExpiry} day(s).`,
      });

      if (!insErr) {
        created++;
        // Mark contract as expiring_soon (best-effort)
        await supabase
          .from('amc_contracts')
          .update({ status: 'expiring_soon' })
          .eq('id', c.id)
          .eq('status', 'active');
      }
    }

    return new Response(
      JSON.stringify({ ok: true, scanned: contracts?.length ?? 0, created, skipped }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
