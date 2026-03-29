import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const TAX_FORMATS: Record<string, { label: string; prefix: string; format: string }> = {
  GST: { label: 'GST Invoice', prefix: 'GSTIN', format: 'Tax Invoice under GST' },
  VAT: { label: 'VAT Invoice', prefix: 'VAT ID', format: 'VAT Invoice' },
  'Sales Tax': { label: 'Invoice', prefix: 'Tax ID', format: 'Standard Invoice' },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { tenant_id, country_code, line_items, tax_id, billing_address, notes } = await req.json()

    if (!tenant_id || !country_code || !line_items?.length) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get country pricing for currency
    const { data: countryPricing } = await supabaseAdmin
      .from('country_pricing')
      .select('currency, currency_symbol')
      .eq('country_code', country_code)
      .maybeSingle()

    const currency = (countryPricing as any)?.currency || 'USD'

    // Get tax rules
    const { data: taxRule } = await supabaseAdmin
      .from('country_tax_rules')
      .select('*')
      .eq('country_code', country_code)
      .eq('is_active', true)
      .maybeSingle()

    // Calculate totals
    const subtotal = line_items.reduce((sum: number, item: any) => {
      return sum + (Number(item.quantity || 1) * Number(item.unit_price || 0))
    }, 0)

    let taxAmount = 0
    let taxName = null
    let taxRate = 0

    if (taxRule) {
      taxName = (taxRule as any).tax_name
      taxRate = Number((taxRule as any).tax_rate || 0)
      
      if ((taxRule as any).is_inclusive) {
        taxAmount = Math.round(subtotal - (subtotal / (1 + taxRate / 100)))
      } else {
        taxAmount = Math.round(subtotal * taxRate / 100)
      }
    }

    const totalAmount = (taxRule as any)?.is_inclusive ? subtotal : subtotal + taxAmount

    // Generate invoice number
    const year = new Date().getFullYear()
    const { count } = await supabaseAdmin
      .from('tenant_invoices')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenant_id)

    const invoiceNumber = `INV-${country_code}-${year}-${String((count || 0) + 1).padStart(4, '0')}`

    // Determine invoice type based on tax
    const taxFormat = TAX_FORMATS[taxName || ''] || TAX_FORMATS['Sales Tax']
    const invoiceType = taxName === 'GST' ? 'gst' : taxName === 'VAT' ? 'vat' : 'standard'

    // Create invoice
    const { data: invoice, error } = await supabaseAdmin
      .from('tenant_invoices')
      .insert({
        tenant_id,
        invoice_number: invoiceNumber,
        country_code,
        currency,
        subtotal: Math.round(subtotal),
        tax_name: taxName,
        tax_rate: taxRate,
        tax_amount: Math.round(taxAmount),
        total_amount: Math.round(totalAmount),
        tax_id: tax_id || null,
        invoice_type: invoiceType,
        status: 'draft',
        due_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        line_items,
        billing_address: billing_address || {},
        notes,
      })
      .select()
      .single()

    if (error) throw error

    return new Response(JSON.stringify({
      success: true,
      invoice,
      tax_format: taxFormat,
      message: `${taxFormat.format} generated: ${invoiceNumber}`,
    }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Invoice generation error:', error)
    return new Response(JSON.stringify({ error: (error as Error).message || 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
