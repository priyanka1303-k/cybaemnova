import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TelephonyPayload {
  action: 'initiate' | 'status' | 'end';
  callLogId?: string;
  mobile: string;
  salesExecutiveId: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, callLogId, mobile, salesExecutiveId }: TelephonyPayload = await req.json();

    // Get telephony configuration
    const { data: config, error: configError } = await supabase
      .from('organization_settings')
      .select('setting_value')
      .eq('setting_key', 'telephony_config')
      .single();

    if (configError) {
      console.error('Error fetching telephony config:', configError);
      throw new Error('Telephony not configured');
    }

    const telephonyConfig = config?.setting_value as {
      enabled: boolean;
      provider: string;
      api_key: string | null;
      api_secret: string | null;
      caller_id: string | null;
      webhook_url: string | null;
    };

    if (!telephonyConfig?.enabled) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Telephony is disabled',
          fallbackToManual: true 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!telephonyConfig.api_key || !telephonyConfig.api_secret) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Telephony credentials not configured',
          fallbackToManual: true 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Log the call attempt
    const { data: callAttempt, error: attemptError } = await supabase
      .from('telephony_call_attempts')
      .insert({
        call_log_id: callLogId || null,
        sales_executive_id: salesExecutiveId,
        mobile,
        provider: telephonyConfig.provider,
        status: 'initiated',
      })
      .select()
      .single();

    if (attemptError) {
      console.error('Error logging call attempt:', attemptError);
    }

    // Generic telephony API call simulation
    // In production, replace with actual Exotel/Twilio/Knowlarity API
    const telephonyResponse = await simulateTelephonyCall({
      provider: telephonyConfig.provider,
      apiKey: telephonyConfig.api_key,
      apiSecret: telephonyConfig.api_secret,
      callerId: telephonyConfig.caller_id || '',
      mobile,
    });

    if (telephonyResponse.success) {
      // Update call attempt with telephony ID
      if (callAttempt) {
        await supabase
          .from('telephony_call_attempts')
          .update({
            telephony_call_id: telephonyResponse.callId,
            status: 'connecting',
          })
          .eq('id', callAttempt.id);
      }

      // Update call log if exists
      if (callLogId) {
        await supabase
          .from('daily_call_logs')
          .update({
            telephony_call_id: telephonyResponse.callId,
            telephony_provider: telephonyConfig.provider,
            call_status: 'in_progress',
            call_start_time: new Date().toISOString(),
          })
          .eq('id', callLogId);
      }

      console.log('Telephony call initiated:', telephonyResponse.callId);

      return new Response(
        JSON.stringify({
          success: true,
          callId: telephonyResponse.callId,
          attemptId: callAttempt?.id,
          message: 'Call initiated successfully',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Log failure
      if (callAttempt) {
        await supabase
          .from('telephony_call_attempts')
          .update({
            status: 'failed',
            error_message: telephonyResponse.error,
          })
          .eq('id', callAttempt.id);
      }

      console.error('Telephony call failed:', telephonyResponse.error);

      return new Response(
        JSON.stringify({
          success: false,
          error: telephonyResponse.error,
          fallbackToManual: true,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  } catch (error: unknown) {
    console.error('Telephony error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: message, 
        fallbackToManual: true 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Simulate telephony call - Replace with actual provider SDK
async function simulateTelephonyCall(params: {
  provider: string;
  apiKey: string;
  apiSecret: string;
  callerId: string;
  mobile: string;
}): Promise<{ success: boolean; callId?: string; error?: string }> {
  // In production, integrate with actual telephony providers:
  // - Exotel: https://exotel.com/docs/api/
  // - Twilio: https://www.twilio.com/docs/voice/api
  // - Knowlarity: https://www.knowlarity.com/developer/
  
  // Simulate API response
  const callId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Return success for demo - replace with actual API call
  return {
    success: true,
    callId,
  };
}