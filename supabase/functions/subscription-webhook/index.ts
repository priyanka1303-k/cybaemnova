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
    const { event_type, payment_gateway, payload } = body

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Handle different webhook events
    switch (event_type) {
      case 'payment.success':
      case 'checkout.session.completed':
      case 'order.paid': {
        const sessionId = payload.metadata?.session_id || payload.notes?.session_id
        if (!sessionId) break

        // Get checkout session
        const { data: session } = await supabaseAdmin
          .from('checkout_sessions')
          .select('*')
          .eq('session_id', sessionId)
          .maybeSingle()

        if (!session || (session as any).payment_status === 'completed') break

        const s = session as any

        // Create tenant (same logic as saas-register)
        const now = new Date()
        const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

        const { data: tenant, error: tenantError } = await supabaseAdmin
          .from('tenants')
          .insert({
            name: s.company_name,
            company_domain: s.company_domain,
            country: s.country_code,
            currency: s.currency,
            slug: s.company_domain.replace(/[^a-z0-9]/g, '-'),
            status: 'active',
            plan: s.plan_type === 'yearly' ? 'yearly' : 'monthly',
            trial_expires_at: trialEnd.toISOString(),
            trial_starts_at: now.toISOString(),
            max_users: s.user_count,
            user_limit: s.user_count,
            is_read_only: false,
          })
          .select()
          .single()

        if (tenantError) {
          console.error('Tenant creation error:', tenantError)
          break
        }

        // Create admin user
        const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: s.admin_email,
          password: s.metadata?.password_hash === 'stored_securely' ? 'temp_password_123' : 'default_pass',
          email_confirm: true,
          user_metadata: {
            full_name: s.admin_name,
            role: 'admin',
            tenant_id: tenant.id,
          },
        })

        if (authError) {
          await supabaseAdmin.from('tenants').delete().eq('id', tenant.id)
          console.error('Auth error:', authError)
          break
        }

        // Set up profile, membership, role
        await supabaseAdmin.from('tenants')
          .update({ primary_admin_id: authUser.user.id })
          .eq('id', tenant.id)

        await supabaseAdmin.from('profiles').upsert({
          id: authUser.user.id,
          email: s.admin_email,
          full_name: s.admin_name,
          tenant_id: tenant.id,
          is_active: true,
          lifecycle_state: 'active',
        })

        await supabaseAdmin.from('tenant_memberships').insert({
          tenant_id: tenant.id,
          user_id: authUser.user.id,
          is_owner: true,
          is_active: true,
        })

        await supabaseAdmin.from('user_roles').insert({
          user_id: authUser.user.id,
          role: 'admin',
        })

        // Create subscription record
        await supabaseAdmin.from('tenant_subscriptions').insert({
          tenant_id: tenant.id,
          plan: s.plan_type === 'yearly' ? 'yearly' : 'monthly',
          status: 'active',
          amount: s.grand_total,
          currency: s.currency,
          user_count: s.user_count,
          enabled_addons: (s.selected_addons || []).map((a: any) => a.key),
          payment_gateway: s.payment_gateway,
          started_at: now.toISOString(),
          next_billing_date: s.plan_type === 'yearly'
            ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString()
            : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        })

        // Create invoice
        const invoiceNum = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        
        // Get tax info
        const { data: taxRule } = await supabaseAdmin
          .from('country_tax_rules')
          .select('*')
          .eq('country_code', s.country_code)
          .eq('is_active', true)
          .maybeSingle()

        let taxAmount = 0
        let taxName = ''
        let taxRate = 0
        if (taxRule) {
          const tr = taxRule as any
          taxRate = tr.tax_rate
          taxName = tr.tax_name
          if (tr.is_inclusive) {
            taxAmount = Math.round(s.grand_total - (s.grand_total / (1 + taxRate / 100)))
          } else {
            taxAmount = Math.round(s.grand_total * taxRate / 100)
          }
        }

        await supabaseAdmin.from('tenant_invoices').insert({
          tenant_id: tenant.id,
          invoice_number: invoiceNum,
          amount: s.grand_total,
          tax_amount: taxAmount,
          tax_name: taxName,
          tax_rate: taxRate,
          total_amount: s.grand_total + (taxRule && !(taxRule as any).is_inclusive ? taxAmount : 0),
          currency: s.currency,
          country_code: s.country_code,
          plan_type: s.plan_type,
          user_count: s.user_count,
          selected_addons: s.selected_addons,
          payment_gateway: s.payment_gateway,
          payment_id: payload.id || s.payment_intent_id,
          status: 'paid',
          paid_at: now.toISOString(),
        })

        // Update checkout session
        await supabaseAdmin.from('checkout_sessions')
          .update({
            payment_status: 'completed',
            tenant_id: tenant.id,
            updated_at: now.toISOString(),
          })
          .eq('session_id', sessionId)

        // Log event
        await supabaseAdmin.from('subscription_events').insert({
          tenant_id: tenant.id,
          subscription_id: payload.id,
          event_type: 'payment_success',
          payment_gateway,
          amount: s.grand_total,
          currency: s.currency,
          status: 'completed',
          metadata: { invoice_number: invoiceNum },
        })

        break
      }

      case 'payment.failed':
      case 'invoice.payment_failed': {
        const tenantId = payload.metadata?.tenant_id
        if (!tenantId) break

        // Get current retry count
        const { data: lastEvent } = await supabaseAdmin
          .from('subscription_events')
          .select('retry_count')
          .eq('tenant_id', tenantId)
          .eq('event_type', 'payment_failed')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        const retryCount = ((lastEvent as any)?.retry_count || 0) + 1
        const maxRetries = 3
        const retryDelayHours = [24, 72, 168] // 1 day, 3 days, 7 days

        // Log failure
        await supabaseAdmin.from('subscription_events').insert({
          tenant_id: tenantId,
          subscription_id: payload.id,
          event_type: 'payment_failed',
          payment_gateway,
          amount: payload.amount || 0,
          currency: payload.currency || 'USD',
          status: 'failed',
          failure_reason: payload.error?.message || payload.error_description || 'Payment declined',
          retry_count: retryCount,
          next_retry_at: retryCount < maxRetries
            ? new Date(Date.now() + (retryDelayHours[retryCount - 1] || 168) * 60 * 60 * 1000).toISOString()
            : null,
        })

        // Grace period logic
        if (retryCount >= maxRetries) {
          // Suspend tenant after max retries
          await supabaseAdmin.from('tenants')
            .update({ status: 'suspended', is_read_only: true })
            .eq('id', tenantId)

          await supabaseAdmin.from('tenant_subscriptions')
            .update({ status: 'past_due' })
            .eq('tenant_id', tenantId)
            .eq('status', 'active')
        } else {
          // Set grace period
          await supabaseAdmin.from('tenants')
            .update({ status: 'grace_period' })
            .eq('id', tenantId)
        }

        break
      }

      case 'subscription.cancelled':
      case 'subscription.deleted': {
        const tenantId = payload.metadata?.tenant_id
        if (!tenantId) break

        // Schedule end-of-period cancellation
        await supabaseAdmin.from('tenant_subscriptions')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
          })
          .eq('tenant_id', tenantId)
          .eq('status', 'active')

        await supabaseAdmin.from('subscription_events').insert({
          tenant_id: tenantId,
          subscription_id: payload.id,
          event_type: 'subscription_cancelled',
          payment_gateway,
          status: 'completed',
        })

        break
      }

      case 'invoice.created':
      case 'subscription.renewed': {
        const tenantId = payload.metadata?.tenant_id
        if (!tenantId) break

        // Create renewal invoice
        const now = new Date()
        const invoiceNum = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`

        await supabaseAdmin.from('tenant_invoices').insert({
          tenant_id: tenantId,
          invoice_number: invoiceNum,
          amount: payload.amount || 0,
          total_amount: payload.amount || 0,
          currency: payload.currency || 'USD',
          payment_gateway,
          payment_id: payload.id,
          status: 'pending',
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })

        // Update next billing date
        const { data: sub } = await supabaseAdmin
          .from('tenant_subscriptions')
          .select('plan')
          .eq('tenant_id', tenantId)
          .eq('status', 'active')
          .maybeSingle()

        if (sub) {
          const nextBilling = (sub as any).plan === 'yearly'
            ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

          await supabaseAdmin.from('tenant_subscriptions')
            .update({ next_billing_date: nextBilling.toISOString() })
            .eq('tenant_id', tenantId)
            .eq('status', 'active')
        }

        await supabaseAdmin.from('subscription_events').insert({
          tenant_id: tenantId,
          subscription_id: payload.id,
          event_type: 'renewal',
          payment_gateway,
          amount: payload.amount || 0,
          currency: payload.currency || 'USD',
          status: 'completed',
          invoice_url: payload.invoice_url || null,
        })

        break
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
