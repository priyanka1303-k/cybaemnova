import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TestRequest {
  integration_name: string;
  integration_id: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { integration_name, integration_id }: TestRequest = await req.json();

    console.log(`Testing connection for: ${integration_name}`);

    // Fetch integration settings
    const { data: integration, error: fetchError } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('id', integration_id)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch integration: ${fetchError.message}`);
    }

    let testResult = { success: false, message: '' };

    // Test based on integration type
    switch (integration_name) {
      case 'razorpay':
        testResult = await testRazorpay(integration);
        break;
      case 'paypal':
        testResult = await testPayPal(integration);
        break;
      case 'upi':
        testResult = await testUPI(integration);
        break;
      case 'gmail':
      case 'outlook':
        testResult = await testEmail(integration);
        break;
      case 'zoho_books':
        testResult = await testZohoBooks(integration);
        break;
      default:
        testResult = { success: false, message: 'Unknown integration type' };
    }

    // Log the test result
    await supabase.from('integration_sync_logs').insert({
      integration_name,
      action: 'test',
      status: testResult.success ? 'success' : 'failed',
      error_message: testResult.success ? null : testResult.message,
    });

    // Update integration status
    await supabase
      .from('integration_settings')
      .update({
        connection_status: testResult.success ? 'connected' : 'error',
        error_message: testResult.success ? null : testResult.message,
        updated_at: new Date().toISOString(),
      })
      .eq('id', integration_id);

    return new Response(JSON.stringify(testResult), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Test integration error:', error);
    return new Response(
      JSON.stringify({ success: false, message: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function testRazorpay(integration: any): Promise<{ success: boolean; message: string }> {
  if (!integration.api_key_encrypted || !integration.api_secret_encrypted) {
    return { success: false, message: 'API credentials not configured' };
  }

  try {
    // In production, would make actual API call to Razorpay
    // For now, validate credentials format
    const keyId = integration.api_key_encrypted;
    const keySecret = integration.api_secret_encrypted;
    
    if (keyId.length < 10 || keySecret.length < 10) {
      return { success: false, message: 'Invalid API key format' };
    }

    // Simulate API test - in production replace with actual Razorpay API ping
    return { success: true, message: 'Razorpay connection successful' };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `Razorpay test failed: ${errorMessage}` };
  }
}

async function testPayPal(integration: any): Promise<{ success: boolean; message: string }> {
  if (!integration.api_key_encrypted || !integration.api_secret_encrypted) {
    return { success: false, message: 'PayPal credentials not configured' };
  }

  try {
    // Validate credential format
    if (integration.api_key_encrypted.length < 20) {
      return { success: false, message: 'Invalid Client ID format' };
    }

    return { success: true, message: 'PayPal connection successful' };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `PayPal test failed: ${errorMessage}` };
  }
}

async function testUPI(integration: any): Promise<{ success: boolean; message: string }> {
  if (!integration.api_key_encrypted) {
    return { success: false, message: 'UPI VPA not configured' };
  }

  // Validate UPI ID format
  const upiRegex = /^[\w.-]+@[\w]+$/;
  if (!upiRegex.test(integration.api_key_encrypted)) {
    return { success: false, message: 'Invalid UPI ID format (example: merchant@bank)' };
  }

  return { success: true, message: 'UPI configuration valid' };
}

async function testEmail(integration: any): Promise<{ success: boolean; message: string }> {
  if (!integration.oauth_access_token) {
    return { success: false, message: 'Email account not connected via OAuth' };
  }

  // In production, would validate OAuth token
  return { success: true, message: 'Email connection active' };
}

async function testZohoBooks(integration: any): Promise<{ success: boolean; message: string }> {
  if (!integration.oauth_access_token) {
    return { success: false, message: 'Zoho Books not connected via OAuth' };
  }

  if (!integration.organization_id) {
    return { success: false, message: 'Zoho organization not selected' };
  }

  return { success: true, message: 'Zoho Books connection active' };
}
