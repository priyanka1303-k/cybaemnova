import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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
    const body = await req.json()
    const { tenantId, users, billingInterval, planKey, planId, action, gateway } = body
    const interval = billingInterval === 'yearly' ? 'yearly' : 'monthly'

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

    // Get plan pricing
    let pricePerUser: number
    let planName: string
    let maxUsers: number

    if (planId) {
      const { data: plan } = await supabaseAdmin
        .from('plans_master')
        .select('*')
        .eq('id', planId)
        .single()

      if (!plan) {
        return new Response(JSON.stringify({ error: 'Plan not found' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      pricePerUser = interval === 'yearly' ? plan.yearly_price_per_user : plan.monthly_price_per_user
      planName = plan.plan_key || plan.plan_name
      maxUsers = plan.max_users
    } else {
      // Fallback to platform pricing config
      const { data: pricingConfig } = await supabaseAdmin
        .from('platform_pricing_config')
        .select('base_price_per_user, yearly_discount_percent')
        .limit(1)
        .maybeSingle()

      pricePerUser = pricingConfig?.base_price_per_user || 1999
      planName = planKey || 'standard'
      maxUsers = 50
    }

    // Get actual user count
    const { count: actualUserCount } = await supabaseAdmin
      .from('tenant_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('is_active', true)

    const userCount = Math.max(1, actualUserCount || users || 1)

    // Handle downgrade — schedule for next billing cycle
    if (action === 'downgrade') {
      const { data: existingSub } = await supabaseAdmin
        .from('tenant_subscriptions')
        .select('id, current_period_end')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .maybeSingle()

      if (existingSub) {
        // Store pending downgrade
        await supabaseAdmin
          .from('tenant_subscriptions')
          .update({
            pending_plan: planName,
            pending_plan_id: planId || null,
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', existingSub.id)

        return new Response(JSON.stringify({
          success: true,
          message: `Downgrade to ${planName} scheduled for ${existingSub.current_period_end || 'next billing cycle'}`,
          scheduled: true,
        }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
    }

    // Calculate amount
    let totalAmount: number
    let periodDays: number

    if (interval === 'yearly') {
      totalAmount = pricePerUser * userCount * 12
      periodDays = 365
    } else {
      totalAmount = pricePerUser * userCount
      periodDays = 30
    }

    // If payment gateway is specified, try to create a checkout session
    if (gateway === 'razorpay') {
      const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
      const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

      if (razorpayKeyId && razorpayKeySecret) {
        // Create Razorpay order
        const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Basic ' + btoa(`${razorpayKeyId}:${razorpayKeySecret}`),
          },
          body: JSON.stringify({
            amount: totalAmount * 100, // paise
            currency: 'INR',
            receipt: `sub_${tenantId}_${Date.now()}`,
            notes: {
              tenant_id: tenantId,
              plan: planName,
              billing_interval: interval,
              users: userCount,
            },
          }),
        })

        if (orderRes.ok) {
          const order = await orderRes.json()
          return new Response(JSON.stringify({
            success: true,
            gateway: 'razorpay',
            orderId: order.id,
            amount: totalAmount,
            currency: 'INR',
            keyId: razorpayKeyId,
            tenantId,
            planName,
            interval,
          }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }
      }
      // Fall through to manual if Razorpay not configured
    }

    if (gateway === 'stripe') {
      const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
      if (stripeKey) {
        const params = new URLSearchParams()
        params.append('mode', 'subscription')
        params.append('success_url', `${Deno.env.get('SITE_URL') || 'https://app.cybaem.com'}/billing?success=true`)
        params.append('cancel_url', `${Deno.env.get('SITE_URL') || 'https://app.cybaem.com'}/billing?cancelled=true`)
        params.append('line_items[0][price_data][currency]', 'inr')
        params.append('line_items[0][price_data][unit_amount]', String(pricePerUser * 100))
        params.append('line_items[0][price_data][recurring][interval]', interval === 'yearly' ? 'year' : 'month')
        params.append('line_items[0][price_data][product_data][name]', `Cybaem Nova - ${planName}`)
        params.append('line_items[0][quantity]', String(userCount))
        params.append('metadata[tenant_id]', tenantId)
        params.append('metadata[plan_name]', planName)
        params.append('metadata[user_id]', userId)

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        })

        if (stripeRes.ok) {
          const session = await stripeRes.json()
          return new Response(JSON.stringify({
            success: true,
            gateway: 'stripe',
            url: session.url,
          }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }
      }
      // Fall through to manual if Stripe not configured
    }

    // Zoho Subscriptions gateway
    if (gateway === 'zoho') {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('email, full_name')
        .eq('id', userId)
        .single()

      if (profile) {
        const { data: zohoResult, error: zohoError } = await fetch(
          `${Deno.env.get('SUPABASE_URL')}/functions/v1/zoho-billing`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': req.headers.get('Authorization') || '',
            },
            body: JSON.stringify({
              action: 'create_subscription',
              tenant_id: tenantId,
              plan_code: planName,
              customer_email: profile.email,
              customer_name: profile.full_name || profile.email,
              billing_interval: interval,
            }),
          }
        ).then(r => r.json()).then(d => ({ data: d, error: null })).catch(e => ({ data: null, error: e }))

        if (zohoResult?.payment_url) {
          return new Response(JSON.stringify({
            success: true,
            gateway: 'zoho',
            url: zohoResult.payment_url,
            payment_url: zohoResult.payment_url,
          }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }
      }
      // Fall through to manual if Zoho not configured
    }

    // Manual activation (no payment gateway configured)
    const now = new Date()
    const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000)

    const { data: existingSub } = await supabaseAdmin
      .from('tenant_subscriptions')
      .select('id')
      .eq('tenant_id', tenantId)
      .maybeSingle()

    const subPayload = {
      is_active: true,
      plan_name: planName,
      plan_id: planId || null,
      active_users: userCount,
      price_per_user: pricePerUser,
      billing_interval: interval,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancelled_at: null,
      updated_at: now.toISOString(),
    }

    if (existingSub) {
      await supabaseAdmin.from('tenant_subscriptions').update(subPayload as any).eq('id', existingSub.id)
    } else {
      await supabaseAdmin.from('tenant_subscriptions').insert({
        tenant_id: tenantId,
        currency: 'INR',
        ...subPayload,
      } as any)
    }

    // Update tenant
    await supabaseAdmin
      .from('tenants')
      .update({
        status: 'active',
        plan: planName,
        is_read_only: false,
        max_users: Math.max(maxUsers, userCount),
        user_limit: Math.max(maxUsers, userCount),
      })
      .eq('id', tenantId)

    // Create invoice
    const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`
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
        line_items: [{ description: `${planName} plan - ${userCount} users - ${interval}`, amount: totalAmount }],
      } as any)

    return new Response(JSON.stringify({
      success: true,
      message: 'Subscription activated',
      invoiceNumber,
      amount: totalAmount,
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
