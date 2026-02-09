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

    const { data: claims, error: claimsError } = await supabase.auth.getClaims(
      authHeader.replace('Bearer ', '')
    )
    if (claimsError || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const userId = claims.claims.sub
    const { tenantId, users } = await req.json()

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

    const userCount = Math.max(1, users || 1)
    const pricePerUser = 1999
    const totalAmount = pricePerUser * userCount
    const now = new Date()
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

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
          active_users: userCount,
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
          plan_name: 'standard',
          price_per_user: pricePerUser,
          currency: 'INR',
          billing_interval: 'monthly',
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
        plan: 'standard',
        is_read_only: false,
        max_users: Math.max(userCount, 5),
        user_limit: Math.max(userCount, 5),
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
        line_items: [{ description: `${userCount} user(s) × ₹${pricePerUser}/mo`, amount: totalAmount }],
      })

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
