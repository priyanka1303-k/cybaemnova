import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  closure_id: string;
  amount: number;
  currency: string;
  payment_gateway: 'razorpay' | 'paypal' | 'upi';
  customer_email?: string;
  customer_phone?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { closure_id, amount, currency, payment_gateway, customer_email, customer_phone }: PaymentRequest = await req.json();

    // Get closure details
    const { data: closure, error: closureError } = await supabase
      .from('closures')
      .select('*')
      .eq('id', closure_id)
      .single();

    if (closureError || !closure) {
      throw new Error('Closure not found');
    }

    let paymentResult: any = {
      success: false,
      gateway: payment_gateway,
      order_id: null,
      payment_url: null,
    };

    // Create payment transaction record
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .insert({
        closure_id,
        amount,
        payment_gateway,
        status: 'pending',
        gateway_response: { currency, initiated_at: new Date().toISOString() },
      })
      .select()
      .single();

    if (txError) {
      throw new Error('Failed to create transaction record');
    }

    switch (payment_gateway) {
      case 'razorpay': {
        const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
        const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
        
        if (!razorpayKeyId || !razorpayKeySecret) {
          // Return mock for demo when keys not configured
          paymentResult = {
            success: true,
            gateway: 'razorpay',
            order_id: `rz_demo_${Date.now()}`,
            transaction_id: transaction.id,
            message: 'Razorpay not configured - demo mode',
            demo: true,
          };
        } else {
          // Create Razorpay order
          const orderData = {
            amount: amount * 100, // Razorpay uses paise
            currency: currency || 'INR',
            receipt: `closure_${closure.deal_number}`,
            notes: {
              closure_id,
              business_name: closure.business_name,
            },
          };

          const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${btoa(`${razorpayKeyId}:${razorpayKeySecret}`)}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(orderData),
          });

          if (razorpayResponse.ok) {
            const order = await razorpayResponse.json();
            paymentResult = {
              success: true,
              gateway: 'razorpay',
              order_id: order.id,
              razorpay_key: razorpayKeyId,
              amount: order.amount,
              currency: order.currency,
              transaction_id: transaction.id,
            };

            // Update transaction with order ID
            await supabase
              .from('payment_transactions')
              .update({ gateway_response: { ...transaction.gateway_response, razorpay_order_id: order.id } })
              .eq('id', transaction.id);
          } else {
            const error = await razorpayResponse.text();
            throw new Error(`Razorpay error: ${error}`);
          }
        }
        break;
      }

      case 'paypal': {
        const paypalClientId = Deno.env.get('PAYPAL_CLIENT_ID');
        const paypalClientSecret = Deno.env.get('PAYPAL_CLIENT_SECRET');
        
        if (!paypalClientId || !paypalClientSecret) {
          paymentResult = {
            success: true,
            gateway: 'paypal',
            order_id: `pp_demo_${Date.now()}`,
            transaction_id: transaction.id,
            message: 'PayPal not configured - demo mode',
            demo: true,
          };
        } else {
          // Get PayPal access token
          const tokenResponse = await fetch('https://api-m.sandbox.paypal.com/v1/oauth2/token', {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${btoa(`${paypalClientId}:${paypalClientSecret}`)}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'grant_type=client_credentials',
          });

          if (tokenResponse.ok) {
            const { access_token } = await tokenResponse.json();

            // Create PayPal order
            const orderResponse = await fetch('https://api-m.sandbox.paypal.com/v2/checkout/orders', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                intent: 'CAPTURE',
                purchase_units: [{
                  reference_id: closure_id,
                  amount: {
                    currency_code: currency === 'INR' ? 'USD' : currency,
                    value: (amount / 83).toFixed(2), // Approximate INR to USD
                  },
                  description: `Payment for ${closure.business_name}`,
                }],
              }),
            });

            if (orderResponse.ok) {
              const order = await orderResponse.json();
              const approveLink = order.links.find((l: any) => l.rel === 'approve');
              
              paymentResult = {
                success: true,
                gateway: 'paypal',
                order_id: order.id,
                payment_url: approveLink?.href,
                transaction_id: transaction.id,
              };

              await supabase
                .from('payment_transactions')
                .update({ gateway_response: { ...transaction.gateway_response, paypal_order_id: order.id } })
                .eq('id', transaction.id);
            }
          }
        }
        break;
      }

      case 'upi': {
        // Generate UPI payment link
        const upiId = Deno.env.get('UPI_VPA') || 'demo@upi';
        const upiLink = `upi://pay?pa=${upiId}&pn=CybaemTech&am=${amount}&cu=INR&tn=Payment%20for%20${encodeURIComponent(closure.business_name)}`;
        
        paymentResult = {
          success: true,
          gateway: 'upi',
          upi_link: upiLink,
          upi_id: upiId,
          transaction_id: transaction.id,
          amount,
          message: 'Scan QR or use UPI link to pay',
        };
        break;
      }
    }

    console.log('Payment initiated:', paymentResult);

    return new Response(JSON.stringify(paymentResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Payment error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
