import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple hash function for OTP (in production, use bcrypt)
const hashOtp = (otp: string): string => {
  let hash = 0;
  for (let i = 0; i < otp.length; i++) {
    const char = otp.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString();
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, identifier, otp } = await req.json();

    if (action === 'send') {
      // Find closure by email or mobile
      const { data: closure, error: closureError } = await supabase
        .from('closures')
        .select('id, business_name, client_email, mobile')
        .or(`client_email.eq.${identifier},mobile.eq.${identifier}`)
        .maybeSingle();

      if (closureError) throw closureError;
      
      if (!closure) {
        return new Response(
          JSON.stringify({ error: 'No account found with this email/mobile' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Generate 6-digit OTP
      const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Delete old tokens for this identifier
      await supabase
        .from('client_otp_tokens')
        .delete()
        .eq('identifier', identifier);

      // Store hashed OTP
      const { error: insertError } = await supabase
        .from('client_otp_tokens')
        .insert({
          identifier,
          otp_hash: hashOtp(generatedOtp),
          expires_at: expiresAt.toISOString(),
        });

      if (insertError) throw insertError;

      // In production, send OTP via SMS/Email
      // For now, log it (visible in edge function logs)
      console.log(`OTP for ${identifier}: ${generatedOtp}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'OTP sent successfully',
          // Remove in production - only for testing
          _debug_otp: generatedOtp 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'verify') {
      // Find valid token
      const { data: token, error: tokenError } = await supabase
        .from('client_otp_tokens')
        .select('*')
        .eq('identifier', identifier)
        .eq('otp_hash', hashOtp(otp))
        .gt('expires_at', new Date().toISOString())
        .eq('verified', false)
        .maybeSingle();

      if (tokenError) throw tokenError;

      if (!token) {
        return new Response(
          JSON.stringify({ error: 'Invalid or expired OTP' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Mark as verified
      await supabase
        .from('client_otp_tokens')
        .update({ verified: true })
        .eq('id', token.id);

      // Get closure data
      const { data: closure } = await supabase
        .from('closures')
        .select('*, delivery_sla(*), client_details(*)')
        .or(`client_email.eq.${identifier},mobile.eq.${identifier}`)
        .single();

      // Generate a session token (simple approach - in production use JWT)
      const sessionToken = crypto.randomUUID();

      return new Response(
        JSON.stringify({ 
          success: true, 
          sessionToken,
          closure
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
