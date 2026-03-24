import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const url = new URL(req.url)
  const gateway = url.searchParams.get('gateway') || 'stripe'
  const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  try {
    const body = await req.text()
    const event = JSON.parse(body)

    if (gateway === 'stripe') {
      const type = event.type
      const data = event.data?.object
      const tenantId = data?.metadata?.tenant_id

      if (!tenantId) return ok()

      if (type === 'checkout.session.completed') {
        await activate(supabaseAdmin, tenantId, data.metadata.plan_name || 'standard', 'stripe', data.amount_total / 100)
      } else if (type === 'invoice.paid') {
        await createInvoice(supabaseAdmin, tenantId, data.amount_paid / 100, 'stripe', data.payment_intent)
      } else if (type === 'invoice.payment_failed') {
        await supabaseAdmin.from('tenants').update({ status: 'past_due' }).eq('id', tenantId)
      } else if (type === 'customer.subscription.deleted') {
        await cancel(supabaseAdmin, tenantId)
      }
    } else if (gateway === 'razorpay') {
      const eventType = event.event
      const payment = event.payload?.payment?.entity
      const tenantId = payment?.notes?.tenant_id

      if (!tenantId) return ok()

      if (eventType === 'payment.captured') {
        await activate(supabaseAdmin, tenantId, payment.notes.plan || 'standard', 'razorpay', payment.amount / 100)
        await createInvoice(supabaseAdmin, tenantId, payment.amount / 100, 'razorpay', payment.id)
      } else if (eventType === 'payment.failed') {
        await supabaseAdmin.from('tenants').update({ status: 'past_due' }).eq('id', tenantId)
      } else if (eventType === 'subscription.cancelled') {
        await cancel(supabaseAdmin, tenantId)
      }
    }

    return ok()
  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(JSON.stringify({ error: 'Failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})

function ok() {
  return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

async function activate(sb: any, tenantId: string, planName: string, provider: string, amount: number) {
  const now = new Date()
  const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  const { data: plan } = await sb.from('plans_master').select('id, max_users').eq('plan_key', planName).maybeSingle()
  const { data: sub } = await sb.from('tenant_subscriptions').select('id').eq('tenant_id', tenantId).maybeSingle()
  const payload = { is_active: true, plan_name: planName, plan_id: plan?.id, current_period_start: now.toISOString(), current_period_end: end.toISOString(), cancelled_at: null, updated_at: now.toISOString() }
  if (sub) { await sb.from('tenant_subscriptions').update(payload as any).eq('id', sub.id) }
  else { await sb.from('tenant_subscriptions').insert({ tenant_id: tenantId, currency: 'INR', billing_interval: 'monthly', active_users: 1, price_per_user: amount, ...payload } as any) }
  await sb.from('tenants').update({ status: 'active', plan: planName, is_read_only: false, max_users: plan?.max_users || 50 }).eq('id', tenantId)
}

async function createInvoice(sb: any, tenantId: string, amount: number, provider: string, paymentId: string) {
  const now = new Date().toISOString()
  await sb.from('tenant_invoices').insert({ tenant_id: tenantId, invoice_number: `INV-${provider.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`, amount, currency: 'INR', status: 'paid', payment_provider: provider, payment_id: paymentId, invoice_date: now, paid_at: now, line_items: [{ description: `Payment via ${provider}`, amount }] } as any)
}

async function cancel(sb: any, tenantId: string) {
  await sb.from('tenant_subscriptions').update({ is_active: false, cancelled_at: new Date().toISOString() } as any).eq('tenant_id', tenantId)
  await sb.from('tenants').update({ status: 'cancelled', is_read_only: true }).eq('id', tenantId)
}
