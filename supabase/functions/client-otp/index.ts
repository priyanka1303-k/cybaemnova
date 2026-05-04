import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// SHA-256 with salt
async function hashOtp(otp: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(otp + salt);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time string compare
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let res = 0;
  for (let i = 0; i < a.length; i++) res |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return res === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, identifier, otp } = await req.json();

    if (!identifier || typeof identifier !== 'string' || identifier.length > 256) {
      return new Response(JSON.stringify({ error: 'Invalid identifier' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'send') {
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

      const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
      const salt = crypto.randomUUID();
      const hash = await hashOtp(generatedOtp, salt);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await supabase.from('client_otp_tokens').delete().eq('identifier', identifier);

      const { error: insertError } = await supabase.from('client_otp_tokens').insert({
        identifier,
        otp_hash: hash,
        salt,
        expires_at: expiresAt.toISOString(),
      });
      if (insertError) throw insertError;

      // Server-side log only; never returned to client
      console.log(`OTP for ${identifier} generated (expires ${expiresAt.toISOString()})`);

      return new Response(
        JSON.stringify({ success: true, message: 'OTP sent successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'verify') {
      if (!otp || typeof otp !== 'string' || !/^\d{4,8}$/.test(otp)) {
        return new Response(JSON.stringify({ error: 'Invalid OTP format' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: token, error: tokenError } = await supabase
        .from('client_otp_tokens')
        .select('*')
        .eq('identifier', identifier)
        .gt('expires_at', new Date().toISOString())
        .eq('verified', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (tokenError) throw tokenError;

      if (!token || !token.salt) {
        return new Response(JSON.stringify({ error: 'Invalid or expired OTP' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const provided = await hashOtp(otp, token.salt);
      if (!safeEqual(provided, token.otp_hash)) {
        return new Response(JSON.stringify({ error: 'Invalid or expired OTP' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      await supabase.from('client_otp_tokens').update({ verified: true }).eq('id', token.id);

      const { data: closure } = await supabase
        .from('closures')
        .select('*, delivery_sla(*), client_details(*)')
        .or(`client_email.eq.${identifier},mobile.eq.${identifier}`)
        .single();

      // Create server-side session
      const sessionToken = crypto.randomUUID();
      const sessionExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await supabase.from('client_sessions').insert({
        session_token: sessionToken,
        identifier,
        closure_id: closure?.id ?? null,
        expires_at: sessionExpires.toISOString(),
        ip_address: req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip'),
        user_agent: req.headers.get('user-agent'),
      });

      return new Response(
        JSON.stringify({ success: true, sessionToken, expiresAt: sessionExpires.toISOString(), closure }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
