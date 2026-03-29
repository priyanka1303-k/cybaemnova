import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3.23.8'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ClickSchema = z.object({
  affiliate_code: z.string().min(1).max(50),
  landing_page: z.string().max(500).optional(),
  referrer_url: z.string().max(500).optional(),
})

const ConversionSchema = z.object({
  affiliate_code: z.string().min(1).max(50),
  email: z.string().email().max(255),
  tenant_id: z.string().uuid().optional(),
  order_amount: z.number().min(0).optional(),
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const action = url.searchParams.get('action')
    const body = await req.json().catch(() => ({}))

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    const userAgent = req.headers.get('user-agent') || ''

    // ─── TRACK CLICK ───
    if (action === 'click') {
      const parsed = ClickSchema.safeParse(body)
      if (!parsed.success) {
        return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const { affiliate_code, landing_page, referrer_url } = parsed.data

      // Find affiliate
      const { data: affiliate } = await supabaseAdmin
        .from('affiliates')
        .select('id, status')
        .eq('affiliate_code', affiliate_code)
        .eq('status', 'active')
        .maybeSingle()

      if (!affiliate) {
        return new Response(JSON.stringify({ error: 'Invalid or inactive affiliate' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Check for duplicate clicks (same IP within 24h)
      const { data: recentClick } = await supabaseAdmin
        .from('referral_clicks')
        .select('id')
        .eq('affiliate_id', affiliate.id)
        .eq('ip_address', clientIp)
        .gte('created_at', new Date(Date.now() - 86400000).toISOString())
        .maybeSingle()

      const isUnique = !recentClick

      // Record click
      await supabaseAdmin.from('referral_clicks').insert({
        affiliate_id: affiliate.id,
        ip_address: clientIp,
        user_agent: userAgent.substring(0, 500),
        referrer_url: referrer_url || null,
        landing_page: landing_page || null,
        is_unique: isUnique,
      })

      // Update affiliate click count
      if (isUnique) {
        await supabaseAdmin.rpc('increment_field', {
          table_name: 'affiliates',
          field_name: 'total_clicks',
          row_id: affiliate.id,
        }).catch(() => {
          // Fallback if RPC doesn't exist
          supabaseAdmin
            .from('affiliates')
            .update({ total_clicks: (affiliate as any).total_clicks + 1 })
            .eq('id', affiliate.id)
        })
      }

      return new Response(JSON.stringify({ success: true, unique: isUnique }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ─── TRACK CONVERSION ───
    if (action === 'convert') {
      const parsed = ConversionSchema.safeParse(body)
      if (!parsed.success) {
        return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const { affiliate_code, email, tenant_id, order_amount } = parsed.data

      // Find affiliate
      const { data: affiliate } = await supabaseAdmin
        .from('affiliates')
        .select('*')
        .eq('affiliate_code', affiliate_code)
        .eq('status', 'active')
        .maybeSingle()

      if (!affiliate) {
        return new Response(JSON.stringify({ error: 'Invalid affiliate' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // ─── FRAUD CHECKS ───
      const fraudFlags: string[] = []

      // 1. Self-referral check
      if ((affiliate as any).email.toLowerCase() === email.toLowerCase()) {
        fraudFlags.push('self_referral')
      }

      // 2. Duplicate conversion check
      const { data: existingConversion } = await supabaseAdmin
        .from('referral_conversions')
        .select('id')
        .eq('converted_email', email.toLowerCase())
        .maybeSingle()

      if (existingConversion) {
        fraudFlags.push('duplicate_email')
      }

      // 3. IP velocity check (multiple conversions from same IP in 1h)
      const { count: ipConversions } = await supabaseAdmin
        .from('referral_clicks')
        .select('id', { count: 'exact', head: true })
        .eq('affiliate_id', (affiliate as any).id)
        .eq('ip_address', clientIp)
        .gte('created_at', new Date(Date.now() - 3600000).toISOString())

      if ((ipConversions || 0) > 5) {
        fraudFlags.push('ip_velocity')
      }

      // Calculate commission
      const commissionRate = Number((affiliate as any).commission_rate || 10)
      const commissionAmount = order_amount
        ? Math.round(order_amount * commissionRate / 100)
        : 0

      const conversionStatus = fraudFlags.length > 0 ? 'flagged' : 'pending'

      // Find latest click for this affiliate
      const { data: latestClick } = await supabaseAdmin
        .from('referral_clicks')
        .select('id')
        .eq('affiliate_id', (affiliate as any).id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      // Record conversion
      const { data: conversion, error } = await supabaseAdmin
        .from('referral_conversions')
        .insert({
          affiliate_id: (affiliate as any).id,
          click_id: latestClick?.id || null,
          tenant_id: tenant_id || null,
          converted_email: email.toLowerCase(),
          conversion_type: tenant_id ? 'subscription' : 'signup',
          order_amount: order_amount || 0,
          commission_amount: commissionAmount,
          commission_type: (affiliate as any).commission_type,
          status: conversionStatus,
          fraud_flags: fraudFlags,
        })
        .select()
        .single()

      if (error) throw error

      // Update affiliate stats (only if not flagged)
      if (fraudFlags.length === 0) {
        await supabaseAdmin
          .from('affiliates')
          .update({
            total_conversions: ((affiliate as any).total_conversions || 0) + 1,
            total_earnings: ((affiliate as any).total_earnings || 0) + commissionAmount,
            updated_at: new Date().toISOString(),
          })
          .eq('id', (affiliate as any).id)
      } else {
        // Increment fraud score
        await supabaseAdmin
          .from('affiliates')
          .update({
            fraud_score: ((affiliate as any).fraud_score || 0) + fraudFlags.length,
            updated_at: new Date().toISOString(),
          })
          .eq('id', (affiliate as any).id)
      }

      return new Response(JSON.stringify({
        success: true,
        conversion_id: conversion.id,
        status: conversionStatus,
        fraud_flags: fraudFlags,
        commission_amount: commissionAmount,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ─── GET AFFILIATE INFO (public) ───
    if (action === 'info') {
      const code = body.affiliate_code || url.searchParams.get('code')
      if (!code) {
        return new Response(JSON.stringify({ error: 'Code required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const { data: affiliate } = await supabaseAdmin
        .from('affiliates')
        .select('name, affiliate_code, status')
        .eq('affiliate_code', code)
        .eq('status', 'active')
        .maybeSingle()

      if (!affiliate) {
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ affiliate }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Invalid action. Use ?action=click|convert|info' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Referral tracking error:', error)
    return new Response(JSON.stringify({ error: (error as Error).message || 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
