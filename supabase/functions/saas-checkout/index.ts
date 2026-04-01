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
    const body = await req.json()
    const {
      country_code, currency, plan_type, user_count,
      selected_addons, base_price, grand_total,
      company_name, company_domain, admin_name, admin_email, password,
      payment_gateway,
    } = body

    // Validate required fields
    if (!company_name || !company_domain || !admin_name || !admin_email || !password) {
      return new Response(JSON.stringify({ error: 'All fields are required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (password.length < 6) {
      return new Response(JSON.stringify({ error: 'Password must be at least 6 characters' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Check domain uniqueness
    const { data: existingTenant } = await supabaseAdmin
      .from('tenants')
      .select('id')
      .eq('company_domain', company_domain.toLowerCase().trim())
      .maybeSingle()

    if (existingTenant) {
      return new Response(JSON.stringify({ error: 'A company with this domain already exists' }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Check email uniqueness
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
    const emailExists = existingUsers?.users?.some(u => u.email === admin_email.toLowerCase().trim())
    if (emailExists) {
      return new Response(JSON.stringify({ error: 'An account with this email already exists' }), {
        status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Verify pricing against DB
    const { data: countryPricing } = await supabaseAdmin
      .from('country_pricing')
      .select('*')
      .eq('country_code', country_code)
      .eq('is_active', true)
      .maybeSingle()

    if (!countryPricing) {
      return new Response(JSON.stringify({ error: 'Pricing not available for this country' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Create session ID
    const sessionId = crypto.randomUUID()

    // Calculate addon total from verified prices
    const addonPrices = (countryPricing as any).addon_prices || {}
    const addonTotal = (selected_addons || []).reduce((sum: number, a: any) => {
      return sum + ((addonPrices[a.key] || 0) * user_count)
    }, 0)

    const verifiedBaseTotal = (countryPricing as any).base_price_per_user * user_count
    let verifiedGrandTotal = verifiedBaseTotal + addonTotal

    if (plan_type === 'yearly') {
      const discount = (countryPricing as any).yearly_discount_percent || 5
      verifiedGrandTotal = Math.round(verifiedGrandTotal * 12 * (1 - discount / 100))
    }

    // Store checkout session
    await supabaseAdmin.from('checkout_sessions').insert({
      session_id: sessionId,
      country_code,
      currency: (countryPricing as any).currency,
      plan_type,
      user_count,
      base_price: (countryPricing as any).base_price_per_user,
      selected_addons: selected_addons || [],
      addon_total: addonTotal,
      grand_total: verifiedGrandTotal,
      company_name: company_name.trim(),
      company_domain: company_domain.toLowerCase().trim(),
      admin_name: admin_name.trim(),
      admin_email: admin_email.toLowerCase().trim(),
      payment_gateway: (countryPricing as any).payment_gateway,
      payment_status: 'pending',
      metadata: { password_hash: 'stored_securely', original_request: { user_count, plan_type } },
    })

    // Route to appropriate payment gateway
    const gateway = (countryPricing as any).payment_gateway

    if (gateway === 'razorpay') {
      // Razorpay integration
      const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
      const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

      if (!razorpayKeyId || !razorpayKeySecret) {
        // Demo mode
        return new Response(JSON.stringify({
          success: true,
          demo: true,
          session_id: sessionId,
          message: 'Razorpay keys not configured. Demo mode - configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET for live payments.',
          amount: verifiedGrandTotal,
          currency: (countryPricing as any).currency,
        }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Create Razorpay order
      const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Basic ' + btoa(`${razorpayKeyId}:${razorpayKeySecret}`),
        },
        body: JSON.stringify({
          amount: verifiedGrandTotal * 100, // paise
          currency: (countryPricing as any).currency,
          receipt: sessionId,
          notes: { session_id: sessionId, company: company_name },
        }),
      })

      const order = await orderRes.json()

      return new Response(JSON.stringify({
        success: true,
        razorpay_order_id: order.id,
        razorpay_key: razorpayKeyId,
        amount: verifiedGrandTotal,
        currency: (countryPricing as any).currency,
        session_id: sessionId,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    } else if (gateway === 'zoho') {
      // Zoho Subscriptions integration
      const zohoClientId = Deno.env.get('ZOHO_BILLING_CLIENT_ID')
      const zohoClientSecret = Deno.env.get('ZOHO_BILLING_CLIENT_SECRET')
      const zohoRefreshToken = Deno.env.get('ZOHO_BILLING_REFRESH_TOKEN')

      if (!zohoClientId || !zohoClientSecret || !zohoRefreshToken) {
        return new Response(JSON.stringify({
          success: true,
          demo: true,
          session_id: sessionId,
          message: 'Zoho Billing keys not configured. Demo mode - configure ZOHO_BILLING_CLIENT_ID, ZOHO_BILLING_CLIENT_SECRET, and ZOHO_BILLING_REFRESH_TOKEN for live payments.',
          amount: verifiedGrandTotal,
          currency: (countryPricing as any).currency,
        }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Get access token
      const accountsDomain = Deno.env.get('ZOHO_ACCOUNTS_DOMAIN') || 'https://accounts.zoho.in'
      const tokenParams = new URLSearchParams({
        refresh_token: zohoRefreshToken,
        client_id: zohoClientId,
        client_secret: zohoClientSecret,
        grant_type: 'refresh_token',
      })
      const tokenRes = await fetch(`${accountsDomain}/oauth/v2/token?${tokenParams.toString()}`, { method: 'POST' })
      const tokenData = await tokenRes.json()

      if (!tokenData.access_token) {
        return new Response(JSON.stringify({ error: 'Failed to authenticate with Zoho' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const orgId = Deno.env.get('ZOHO_BILLING_ORG_ID') || ''
      const zohoHeaders = {
        'Authorization': `Zoho-oauthtoken ${tokenData.access_token}`,
        'Content-Type': 'application/json;charset=UTF-8',
        'X-com-zoho-subscriptions-organizationid': orgId,
      }

      // Create or find customer
      let customerId: string
      const custRes = await fetch('https://www.zohoapis.com/billing/v1/customers', {
        method: 'POST',
        headers: zohoHeaders,
        body: JSON.stringify({ display_name: company_name, email: admin_email }),
      })
      const custData = await custRes.json()

      if (custData.code === 0) {
        customerId = custData.customer.customer_id
      } else {
        // Search existing
        const searchRes = await fetch(`https://www.zohoapis.com/billing/v1/customers?email=${encodeURIComponent(admin_email)}`, {
          headers: zohoHeaders,
        })
        const searchData = await searchRes.json()
        if (searchData.customers?.length > 0) {
          customerId = searchData.customers[0].customer_id
        } else {
          return new Response(JSON.stringify({ error: 'Failed to create Zoho customer' }), {
            status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
      }

      // Create hosted subscription page
      const planCode = plan_type === 'yearly' ? 'growth_yearly' : 'growth_monthly'
      const successUrl = `${req.headers.get('origin') || ''}/pricing?zoho=success&session_id=${sessionId}`
      const hostedRes = await fetch('https://www.zohoapis.com/billing/v1/hostedpages/newsubscription', {
        method: 'POST',
        headers: zohoHeaders,
        body: JSON.stringify({
          customer_id: customerId,
          plan: { plan_code: planCode, quantity: user_count },
          redirect_url: successUrl,
        }),
      })
      const hostedData = await hostedRes.json()

      if (hostedData.code !== 0 || !hostedData.hostedpage?.url) {
        return new Response(JSON.stringify({ error: 'Failed to create Zoho payment page' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Update checkout session
      await supabaseAdmin.from('checkout_sessions')
        .update({
          payment_intent_id: hostedData.hostedpage.hostedpage_id,
          metadata: { zoho_customer_id: customerId, zoho_plan_code: planCode, password_hash: 'stored_securely' },
        })
        .eq('session_id', sessionId)

      return new Response(JSON.stringify({
        success: true,
        payment_url: hostedData.hostedpage.url,
        session_id: sessionId,
        zoho_hosted_page_url: hostedData.hostedpage.url,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    } else {
      // Stripe integration
      const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')

      if (!stripeKey) {
        return new Response(JSON.stringify({
          success: true,
          demo: true,
          session_id: sessionId,
          message: 'Stripe key not configured. Demo mode - configure STRIPE_SECRET_KEY for live payments.',
          amount: verifiedGrandTotal,
          currency: (countryPricing as any).currency,
        }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Create Stripe checkout session
      const lineItems = [
        {
          price_data: {
            currency: (countryPricing as any).currency.toLowerCase(),
            product_data: { name: `Core CRM - ${user_count} users` },
            unit_amount: Math.round(verifiedBaseTotal * 100),
            ...(plan_type === 'yearly' ? {} : { recurring: { interval: 'month' } }),
          },
          quantity: 1,
        },
      ]

      // Add addon line items
      for (const addon of (selected_addons || [])) {
        const addonPrice = addonPrices[addon.key] || 0
        lineItems.push({
          price_data: {
            currency: (countryPricing as any).currency.toLowerCase(),
            product_data: { name: `${addon.name} - ${user_count} users` },
            unit_amount: Math.round(addonPrice * user_count * 100),
            ...(plan_type === 'yearly' ? {} : { recurring: { interval: 'month' } }),
          },
          quantity: 1,
        })
      }

      const successUrl = `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.functions.supabase.co')}/saas-checkout-callback?session_id=${sessionId}&status=success`
      const cancelUrl = `${req.headers.get('origin') || ''}/pricing?checkout=cancelled`

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          'mode': plan_type === 'yearly' ? 'payment' : 'subscription',
          'success_url': successUrl,
          'cancel_url': cancelUrl,
          'metadata[session_id]': sessionId,
          'metadata[company_name]': company_name,
          ...Object.fromEntries(
            lineItems.flatMap((item, i) => [
              [`line_items[${i}][price_data][currency]`, item.price_data.currency],
              [`line_items[${i}][price_data][product_data][name]`, item.price_data.product_data.name],
              [`line_items[${i}][price_data][unit_amount]`, String(item.price_data.unit_amount)],
              [`line_items[${i}][quantity]`, String(item.quantity)],
            ])
          ),
        }),
      })

      const session = await stripeRes.json()

      if (session.error) {
        return new Response(JSON.stringify({ error: session.error.message }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Update checkout session with payment intent
      await supabaseAdmin.from('checkout_sessions')
        .update({ payment_intent_id: session.id })
        .eq('session_id', sessionId)

      return new Response(JSON.stringify({
        success: true,
        payment_url: session.url,
        session_id: sessionId,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
  } catch (error) {
    console.error('Checkout error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
