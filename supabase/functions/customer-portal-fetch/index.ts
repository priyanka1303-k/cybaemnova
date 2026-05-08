// Public customer portal data fetcher. Validates token and returns customer's invoices/payments.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { token } = await req.json();
    if (!token || typeof token !== 'string') {
      return new Response(JSON.stringify({ error: 'Token required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: tokenRow, error: tokErr } = await supabase
      .from('customer_portal_tokens')
      .select('*')
      .eq('token', token)
      .eq('is_active', true)
      .maybeSingle();
    if (tokErr) throw tokErr;
    if (!tokenRow) return new Response(JSON.stringify({ error: 'Invalid or revoked link' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    if (tokenRow.expires_at && new Date(tokenRow.expires_at) < new Date()) {
      return new Response(JSON.stringify({ error: 'Link has expired' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Update last_accessed
    await supabase.from('customer_portal_tokens').update({ last_accessed_at: new Date().toISOString() }).eq('id', tokenRow.id);

    const tenantId = tokenRow.tenant_id;
    const email = tokenRow.customer_email.toLowerCase();

    const { data: invoices = [] } = await supabase
      .from('gst_invoices')
      .select('id, invoice_number, invoice_date, due_date, total_amount, amount_paid, amount_due, currency, status, contact_email')
      .eq('tenant_id', tenantId)
      .ilike('contact_email', email)
      .order('invoice_date', { ascending: false });

    const invoiceIds = (invoices || []).map((i: any) => i.id);
    let payments: any[] = [];
    if (invoiceIds.length) {
      const { data: pays = [] } = await supabase
        .from('invoice_payments')
        .select('*')
        .in('invoice_id', invoiceIds)
        .order('payment_date', { ascending: false });
      payments = pays || [];
    }

    const totals = (invoices || []).reduce((acc: any, i: any) => ({
      billed: acc.billed + Number(i.total_amount || 0),
      paid: acc.paid + Number(i.amount_paid || 0),
      outstanding: acc.outstanding + Number(i.amount_due || 0),
    }), { billed: 0, paid: 0, outstanding: 0 });

    return new Response(JSON.stringify({
      customer: { name: tokenRow.customer_name, email: tokenRow.customer_email },
      invoices,
      payments,
      totals,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
