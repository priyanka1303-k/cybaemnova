import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ZohoSyncRequest {
  action: 'create_customer' | 'create_invoice' | 'update_payment' | 'check_connection';
  closure_id?: string;
  invoice_id?: string;
  payment_amount?: number;
}

async function getZohoAccessToken(supabase: any): Promise<string | null> {
  const { data: settings } = await supabase
    .from('zoho_settings')
    .select('*')
    .single();

  if (!settings || !settings.is_connected) {
    return null;
  }

  // Check if token is expired
  if (settings.token_expires_at && new Date(settings.token_expires_at) < new Date()) {
    // Refresh token
    const clientId = Deno.env.get('ZOHO_CLIENT_ID');
    const clientSecret = Deno.env.get('ZOHO_CLIENT_SECRET');
    
    if (!clientId || !clientSecret || !settings.refresh_token) {
      return null;
    }

    const response = await fetch('https://accounts.zoho.com/oauth/v2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        refresh_token: settings.refresh_token,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
      }),
    });

    if (response.ok) {
      const tokens = await response.json();
      await supabase
        .from('zoho_settings')
        .update({
          access_token: tokens.access_token,
          token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        })
        .eq('id', settings.id);
      
      return tokens.access_token;
    }
    return null;
  }

  return settings.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, closure_id, invoice_id, payment_amount }: ZohoSyncRequest = await req.json();

    const zohoClientId = Deno.env.get('ZOHO_CLIENT_ID');
    const zohoClientSecret = Deno.env.get('ZOHO_CLIENT_SECRET');

    // Check if Zoho is configured
    if (!zohoClientId || !zohoClientSecret) {
      console.log('Zoho Books not configured - returning demo response');
      return new Response(
        JSON.stringify({
          success: true,
          demo: true,
          message: 'Zoho Books not configured - demo mode',
          action,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accessToken = await getZohoAccessToken(supabase);
    if (!accessToken) {
      return new Response(
        JSON.stringify({ success: false, error: 'Zoho not connected or token expired' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: settings } = await supabase
      .from('zoho_settings')
      .select('organization_id')
      .single();

    const orgId = settings?.organization_id;
    const zohoBaseUrl = 'https://books.zoho.com/api/v3';

    let result: any = { success: false };

    switch (action) {
      case 'check_connection': {
        const response = await fetch(`${zohoBaseUrl}/organizations`, {
          headers: { 'Authorization': `Zoho-oauthtoken ${accessToken}` },
        });
        result = {
          success: response.ok,
          connected: response.ok,
          message: response.ok ? 'Connected to Zoho Books' : 'Connection failed',
        };
        break;
      }

      case 'create_customer': {
        if (!closure_id) throw new Error('closure_id required');

        const { data: closure } = await supabase
          .from('closures')
          .select('*')
          .eq('id', closure_id)
          .single();

        if (!closure) throw new Error('Closure not found');

        const customerData = {
          contact_name: closure.business_name,
          company_name: closure.business_name,
          email: closure.client_email,
          phone: closure.mobile,
        };

        const response = await fetch(`${zohoBaseUrl}/contacts?organization_id=${orgId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(customerData),
        });

        if (response.ok) {
          const data = await response.json();
          result = {
            success: true,
            customer_id: data.contact.contact_id,
            message: 'Customer created in Zoho Books',
          };
        } else {
          const error = await response.text();
          throw new Error(`Zoho error: ${error}`);
        }
        break;
      }

      case 'create_invoice': {
        if (!closure_id) throw new Error('closure_id required');

        const { data: closure } = await supabase
          .from('closures')
          .select('*')
          .eq('id', closure_id)
          .single();

        if (!closure) throw new Error('Closure not found');

        const invoiceData = {
          customer_name: closure.business_name,
          line_items: [{
            name: 'Website Development',
            rate: closure.amount,
            quantity: 1,
          }],
          date: new Date().toISOString().split('T')[0],
        };

        const response = await fetch(`${zohoBaseUrl}/invoices?organization_id=${orgId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(invoiceData),
        });

        if (response.ok) {
          const data = await response.json();
          
          // Update local invoice with Zoho ID
          if (invoice_id) {
            await supabase
              .from('invoices')
              .update({
                zoho_invoice_id: data.invoice.invoice_id,
                zoho_sync_status: 'synced',
                zoho_sync_at: new Date().toISOString(),
              })
              .eq('id', invoice_id);
          }

          result = {
            success: true,
            invoice_id: data.invoice.invoice_id,
            invoice_number: data.invoice.invoice_number,
            message: 'Invoice created in Zoho Books',
          };
        } else {
          const error = await response.text();
          
          if (invoice_id) {
            await supabase
              .from('invoices')
              .update({ zoho_sync_status: 'failed' })
              .eq('id', invoice_id);
          }
          
          throw new Error(`Zoho error: ${error}`);
        }
        break;
      }

      case 'update_payment': {
        if (!invoice_id || !payment_amount) throw new Error('invoice_id and payment_amount required');

        const { data: invoice } = await supabase
          .from('invoices')
          .select('zoho_invoice_id')
          .eq('id', invoice_id)
          .single();

        if (!invoice?.zoho_invoice_id) {
          throw new Error('Invoice not synced to Zoho');
        }

        const paymentData = {
          invoice_id: invoice.zoho_invoice_id,
          amount: payment_amount,
          date: new Date().toISOString().split('T')[0],
          payment_mode: 'Online',
        };

        const response = await fetch(`${zohoBaseUrl}/customerpayments?organization_id=${orgId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentData),
        });

        if (response.ok) {
          result = {
            success: true,
            message: 'Payment recorded in Zoho Books',
          };
        } else {
          const error = await response.text();
          throw new Error(`Zoho error: ${error}`);
        }
        break;
      }
    }

    // Update last sync time
    await supabase
      .from('zoho_settings')
      .update({ last_sync_at: new Date().toISOString() })
      .limit(1);

    console.log('Zoho sync result:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Zoho sync error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
