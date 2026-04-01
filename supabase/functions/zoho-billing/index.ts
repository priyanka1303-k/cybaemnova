import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const ZOHO_API_BASE = 'https://www.zohoapis.com/billing/v1'

interface ZohoTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

async function getZohoAccessToken(): Promise<string> {
  const clientId = Deno.env.get('ZOHO_BILLING_CLIENT_ID')
  const clientSecret = Deno.env.get('ZOHO_BILLING_CLIENT_SECRET')
  const refreshToken = Deno.env.get('ZOHO_BILLING_REFRESH_TOKEN')
  const accountsDomain = Deno.env.get('ZOHO_ACCOUNTS_DOMAIN') || 'https://accounts.zoho.in'

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Zoho Billing API credentials not configured')
  }

  const params = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
  })

  const res = await fetch(`${accountsDomain}/oauth/v2/token?${params.toString()}`, {
    method: 'POST',
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Zoho token refresh failed [${res.status}]: ${errText}`)
  }

  const data: ZohoTokenResponse = await res.json()
  return data.access_token
}

async function zohoRequest(accessToken: string, path: string, method = 'GET', body?: any) {
  const orgId = Deno.env.get('ZOHO_BILLING_ORG_ID') || ''
  const res = await fetch(`${ZOHO_API_BASE}${path}`, {
    method,
    headers: {
      'Authorization': `Zoho-oauthtoken ${accessToken}`,
      'Content-Type': 'application/json;charset=UTF-8',
      'X-com-zoho-subscriptions-organizationid': orgId,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json()
  if (!res.ok || data.code !== 0) {
    throw new Error(`Zoho API error [${res.status}]: ${JSON.stringify(data)}`)
  }
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    const body = await req.json()
    const { action } = body

    // ── WEBHOOK from Zoho ──
    if (action === 'webhook') {
      const { event_type, data: eventData } = body

      // Log every webhook event
      await supabaseAdmin.from('zoho_billing_logs').insert({
        event_type,
        zoho_subscription_id: eventData?.subscription?.subscription_id,
        zoho_customer_id: eventData?.subscription?.customer_id || eventData?.customer?.customer_id,
        zoho_plan_code: eventData?.subscription?.plan?.plan_code,
        payload: eventData,
        status: 'received',
      } as any)

      const subscriptionId = eventData?.subscription?.subscription_id
      if (!subscriptionId) {
        return new Response(JSON.stringify({ success: true, message: 'No subscription in event' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Find tenant by Zoho subscription ID
      const { data: tenantSub } = await supabaseAdmin
        .from('tenant_subscriptions')
        .select('id, tenant_id')
        .eq('zoho_subscription_id', subscriptionId)
        .maybeSingle()

      if (!tenantSub) {
        console.warn(`No tenant found for Zoho subscription ${subscriptionId}`)
        return new Response(JSON.stringify({ success: true, message: 'Tenant not found' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const tenantId = tenantSub.tenant_id

      switch (event_type) {
        case 'subscription_created':
        case 'subscription_renewed':
        case 'subscription_upgraded':
        case 'subscription_downgraded':
        case 'subscription_reactivated': {
          const sub = eventData.subscription
          const planCode = sub.plan?.plan_code || ''
          const planName = planCode.includes('enterprise') ? 'enterprise'
            : planCode.includes('growth') ? 'growth' : 'starter'

          await supabaseAdmin.from('tenant_subscriptions').update({
            is_active: true,
            plan_name: planName,
            billing_interval: sub.interval === 1 ? 'monthly' : 'yearly',
            current_period_start: sub.current_term_starts_at,
            current_period_end: sub.current_term_ends_at,
            payment_provider: 'zoho',
            updated_at: new Date().toISOString(),
          } as any).eq('id', tenantSub.id)

          await supabaseAdmin.from('tenants').update({
            status: 'active',
            plan: planName,
            is_read_only: false,
          }).eq('id', tenantId)

          // Create invoice record
          if (eventData.invoice) {
            await supabaseAdmin.from('tenant_invoices').insert({
              tenant_id: tenantId,
              invoice_number: eventData.invoice.invoice_number || `ZOHO-${Date.now()}`,
              amount: eventData.invoice.total || sub.amount,
              currency: sub.currency_code || 'INR',
              status: 'paid',
              payment_provider: 'zoho',
              invoice_date: new Date().toISOString(),
              paid_at: new Date().toISOString(),
              line_items: [{ description: `${planName} plan via Zoho`, amount: sub.amount }],
            } as any)
          }
          break
        }

        case 'subscription_cancelled':
        case 'subscription_expired': {
          await supabaseAdmin.from('tenant_subscriptions').update({
            is_active: false,
            cancelled_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as any).eq('id', tenantSub.id)

          await supabaseAdmin.from('tenants').update({
            status: 'suspended',
            is_read_only: true,
          }).eq('id', tenantId)
          break
        }

        case 'payment_declined':
        case 'payment_failure': {
          await supabaseAdmin.from('tenants').update({
            status: 'past_due',
          }).eq('id', tenantId)
          break
        }
      }

      // Update log status
      await supabaseAdmin.from('zoho_billing_logs').update({
        status: 'processed',
        processed_at: new Date().toISOString(),
        tenant_id: tenantId,
      } as any).eq('zoho_subscription_id', subscriptionId).eq('status', 'received')

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── CREATE SUBSCRIPTION ──
    if (action === 'create_subscription') {
      const { tenant_id, plan_code, customer_email, customer_name, billing_interval, redirect_url } = body

      // Validate auth
      const authHeader = req.headers.get('Authorization')
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const supabaseUser = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } }
      )
      const { data: { user } } = await supabaseUser.auth.getUser()
      if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const accessToken = await getZohoAccessToken()

      // Step 1: Create or find customer
      let customerId: string
      try {
        const customerRes = await zohoRequest(accessToken, '/customers', 'POST', {
          display_name: customer_name,
          email: customer_email,
        })
        customerId = customerRes.customer.customer_id
      } catch (e: any) {
        // If customer exists, search
        const searchRes = await zohoRequest(accessToken, `/customers?email=${encodeURIComponent(customer_email)}`)
        if (searchRes.customers?.length > 0) {
          customerId = searchRes.customers[0].customer_id
        } else {
          throw new Error(`Failed to create Zoho customer: ${e.message}`)
        }
      }

      // Step 2: Create hosted subscription page
      const subscriptionPayload: any = {
        customer_id: customerId,
        plan: {
          plan_code: plan_code,
        },
        redirect_url: redirect_url || `${Deno.env.get('SITE_URL') || 'https://app.example.com'}/billing?zoho=success`,
      }

      if (billing_interval === 'yearly') {
        subscriptionPayload.plan.plan_code = `${plan_code}_yearly`
      }

      const hostedRes = await zohoRequest(accessToken, '/hostedpages/newsubscription', 'POST', subscriptionPayload)

      const hostedPageUrl = hostedRes.hostedpage?.url
      const hostedPageId = hostedRes.hostedpage?.hostedpage_id

      // Store pending subscription
      const { data: existingSub } = await supabaseAdmin
        .from('tenant_subscriptions')
        .select('id')
        .eq('tenant_id', tenant_id)
        .maybeSingle()

      const subPayload = {
        zoho_customer_id: customerId,
        payment_provider: 'zoho',
        updated_at: new Date().toISOString(),
      }

      if (existingSub) {
        await supabaseAdmin.from('tenant_subscriptions').update(subPayload as any).eq('id', existingSub.id)
      } else {
        await supabaseAdmin.from('tenant_subscriptions').insert({
          tenant_id,
          ...subPayload,
          is_active: false,
          plan_name: plan_code,
          billing_interval: billing_interval || 'monthly',
          currency: 'INR',
        } as any)
      }

      // Log
      await supabaseAdmin.from('zoho_billing_logs').insert({
        tenant_id,
        event_type: 'subscription_initiated',
        zoho_customer_id: customerId,
        zoho_plan_code: plan_code,
        payload: { hostedpage_id: hostedPageId, plan_code, billing_interval },
        status: 'pending',
      } as any)

      return new Response(JSON.stringify({
        success: true,
        payment_url: hostedPageUrl,
        hosted_page_id: hostedPageId,
        customer_id: customerId,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── CHECK SUBSCRIPTION STATUS ──
    if (action === 'check_status') {
      const { zoho_subscription_id } = body
      const accessToken = await getZohoAccessToken()
      const subRes = await zohoRequest(accessToken, `/subscriptions/${zoho_subscription_id}`)

      return new Response(JSON.stringify({
        success: true,
        subscription: subRes.subscription,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ── CANCEL SUBSCRIPTION ──
    if (action === 'cancel_subscription') {
      const { zoho_subscription_id, cancel_at_end } = body

      const authHeader = req.headers.get('Authorization')
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const accessToken = await getZohoAccessToken()
      const cancelRes = await zohoRequest(
        accessToken,
        `/subscriptions/${zoho_subscription_id}/cancel?cancel_at_end=${cancel_at_end !== false}`,
        'POST'
      )

      return new Response(JSON.stringify({
        success: true,
        message: cancel_at_end !== false ? 'Subscription will cancel at end of term' : 'Subscription cancelled immediately',
        subscription: cancelRes.subscription,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Zoho billing error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'

    // Try to log the error
    try {
      await supabaseAdmin.from('zoho_billing_logs').insert({
        event_type: 'error',
        payload: { error: message },
        status: 'failed',
        error_message: message,
      } as any)
    } catch (_) { /* ignore logging errors */ }

    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
