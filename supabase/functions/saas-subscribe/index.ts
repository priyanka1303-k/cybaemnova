import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const userId = user.id
    const { tenantId, users, billingInterval, targetPlan } = await req.json()
    const interval = billingInterval === 'yearly' ? 'yearly' : 'monthly'
    const planName = targetPlan || 'standard'

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Verify user is tenant owner
    const { data: membership } = await supabaseAdmin
      .from('tenant_memberships')
      .select('is_owner')
      .eq('tenant_id', tenantId)
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (!membership?.is_owner) {
      return new Response(JSON.stringify({ error: 'Only tenant owners can manage subscriptions' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Get platform pricing config
    const { data: pricingConfig } = await supabaseAdmin
      .from('platform_pricing_config')
      .select('base_price_per_user, yearly_discount_percent')
      .limit(1)
      .maybeSingle()

    const pricePerUser = pricingConfig?.base_price_per_user || 1999
    const yearlyDiscountPercent = pricingConfig?.yearly_discount_percent || 5

    // Get actual active user count from memberships for accuracy
    const { count: actualUserCount } = await supabaseAdmin
      .from('tenant_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('is_active', true)

    const userCount = Math.max(1, actualUserCount || users || 1)

    // Calculate amount
    let totalAmount: number
    let periodDays: number

    if (interval === 'yearly') {
      const monthlyTotal = pricePerUser * userCount
      const yearlyBeforeDiscount = monthlyTotal * 12
      const discount = Math.round(yearlyBeforeDiscount * yearlyDiscountPercent / 100)
      totalAmount = yearlyBeforeDiscount - discount
      periodDays = 365
    } else {
      totalAmount = pricePerUser * userCount
      periodDays = 30
    }

    const now = new Date()
    const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000)

    // Create or update subscription
    const { data: existingSub } = await supabaseAdmin
      .from('tenant_subscriptions')
      .select('id')
      .eq('tenant_id', tenantId)
      .maybeSingle()

    if (existingSub) {
      await supabaseAdmin
        .from('tenant_subscriptions')
        .update({
          is_active: true,
          plan_name: planName,
          active_users: userCount,
          price_per_user: pricePerUser,
          billing_interval: interval,
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          cancelled_at: null,
          updated_at: now.toISOString(),
        })
        .eq('id', existingSub.id)
    } else {
      await supabaseAdmin
        .from('tenant_subscriptions')
        .insert({
          tenant_id: tenantId,
          plan_name: planName,
          price_per_user: pricePerUser,
          currency: 'INR',
          billing_interval: interval,
          active_users: userCount,
          is_active: true,
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        })
    }

    // Update tenant status
    await supabaseAdmin
      .from('tenants')
      .update({
        status: 'active',
        plan: planName,
        is_read_only: false,
        max_users: Math.max(userCount, 5),
        user_limit: Math.max(userCount, 5),
      })
      .eq('id', tenantId)

    // Create invoice
    const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`
    const lineDescription = interval === 'yearly'
      ? `${userCount} user(s) × ₹${pricePerUser}/mo × 12mo – ${yearlyDiscountPercent}% discount`
      : `${userCount} user(s) × ₹${pricePerUser}/mo`

    await supabaseAdmin
      .from('tenant_invoices')
      .insert({
        tenant_id: tenantId,
        invoice_number: invoiceNumber,
        amount: totalAmount,
        currency: 'INR',
        status: 'paid',
        payment_provider: 'manual',
        invoice_date: now.toISOString(),
        paid_at: now.toISOString(),
        line_items: [{ description: lineDescription, amount: totalAmount }],
      })

    return new Response(JSON.stringify({
      success: true,
      message: 'Subscription activated',
      invoiceNumber,
      amount: totalAmount,
      billingInterval: interval,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Subscribe error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
