// Recurring billing dispatcher: generates invoices for due recurring schedules and subscriptions.
// Can be called manually or via pg_cron daily.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function nextDate(dateStr: string, cycle: string): string {
  const d = new Date(dateStr);
  switch (cycle) {
    case 'weekly': d.setDate(d.getDate() + 7); break;
    case 'monthly': d.setMonth(d.getMonth() + 1); break;
    case 'quarterly': d.setMonth(d.getMonth() + 3); break;
    case 'half_yearly': d.setMonth(d.getMonth() + 6); break;
    case 'yearly': d.setFullYear(d.getFullYear() + 1); break;
    default: d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const today = new Date().toISOString().slice(0, 10);
    let generated = 0;

    // 1) Recurring schedules
    const { data: schedules, error: schedErr } = await supabase
      .from('recurring_schedules')
      .select('*')
      .eq('status', 'active')
      .lte('next_run_date', today);
    if (schedErr) throw schedErr;

    for (const s of schedules || []) {
      try {
        const total = Number(s.amount) || 0;
        const taxRate = 18;
        const taxable = total / (1 + taxRate / 100);
        const tax = total - taxable;

        const { data: inv, error: invErr } = await supabase.from('gst_invoices').insert({
          tenant_id: s.tenant_id,
          invoice_number: `INV-REC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          invoice_type: 'recurring',
          business_name: s.customer_name,
          contact_email: s.customer_email,
          billing_address: s.billing_address,
          client_gstin: s.customer_gstin,
          currency: (s.template_data?.currency) || 'INR',
          invoice_date: today,
          due_date: nextDate(today, 'monthly'),
          subtotal: taxable,
          taxable_amount: taxable,
          igst_amount: tax,
          total_amount: total,
          amount_due: total,
          status: 'sent',
          notes: `Auto-generated from recurring schedule: ${s.name}`,
          created_by: s.created_by,
        }).select().single();
        if (invErr) throw invErr;

        const newOccurrences = (s.occurrences_done || 0) + 1;
        const completed = s.occurrences_limit && newOccurrences >= s.occurrences_limit;
        await supabase.from('recurring_schedules').update({
          last_invoice_id: inv.id,
          occurrences_done: newOccurrences,
          next_run_date: nextDate(s.next_run_date, s.billing_cycle),
          status: completed ? 'completed' : 'active',
        }).eq('id', s.id);
        generated++;
      } catch (e) {
        console.error('Schedule error', s.id, e);
      }
    }

    // 2) Active subscriptions due
    const { data: subs, error: subErr } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('status', 'active')
      .lte('next_billing_date', today);
    if (subErr) throw subErr;

    for (const sub of subs || []) {
      try {
        const total = Number(sub.unit_price) * Number(sub.quantity);
        const { data: inv, error: invErr } = await supabase.from('gst_invoices').insert({
          tenant_id: sub.tenant_id,
          invoice_number: `INV-SUB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          invoice_type: 'subscription',
          business_name: sub.customer_name,
          contact_email: sub.customer_email,
          billing_address: sub.billing_address,
          client_gstin: sub.customer_gstin,
          currency: sub.currency || 'INR',
          invoice_date: today,
          due_date: nextDate(today, 'monthly'),
          subtotal: total,
          taxable_amount: total,
          total_amount: total,
          amount_due: total,
          status: 'sent',
          notes: `Subscription billing: ${sub.subscription_number}`,
          created_by: sub.created_by,
        }).select().single();
        if (invErr) throw invErr;

        await supabase.from('subscriptions').update({
          last_invoice_date: today,
          next_billing_date: nextDate(sub.next_billing_date, sub.billing_cycle),
        }).eq('id', sub.id);
        generated++;
      } catch (e) {
        console.error('Sub error', sub.id, e);
      }
    }

    return new Response(JSON.stringify({ generated, schedules_processed: schedules?.length || 0, subs_processed: subs?.length || 0 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
