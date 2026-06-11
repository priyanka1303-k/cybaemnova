// Proposal v2 e-signature edge function — OTP request, OTP verify + signature save.
// Public access (no JWT). Validates against share_token on proposals_v2.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hashOtp(otp: string, salt: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(otp + salt));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(url, key);

    const body = await req.json();
    const action = body.action as 'send_otp' | 'verify_and_sign';
    const token = String(body.share_token || '').trim();
    const email = String(body.signer_email || '').trim().toLowerCase();
    if (!token) return json({ error: 'share_token required' }, 400);

    const { data: prop, error: pe } = await supabase
      .from('proposals_v2')
      .select('id, tenant_id, share_token, share_expires_at, status, client_email, client_company')
      .eq('share_token', token).maybeSingle();
    if (pe || !prop) return json({ error: 'Invalid share link' }, 404);
    if (prop.share_expires_at && new Date(prop.share_expires_at) < new Date()) {
      return json({ error: 'Share link expired' }, 410);
    }

    const identifier = `proposal-v2:${prop.id}:${email}`;

    if (action === 'send_otp') {
      if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Valid email required' }, 400);
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const salt = crypto.randomUUID();
      const hash = await hashOtp(otp, salt);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      await supabase.from('client_otp_tokens').delete().eq('identifier', identifier);
      await supabase.from('client_otp_tokens').insert({ identifier, otp_hash: hash, salt, expires_at: expiresAt });

      // Best-effort send via branded-email-send if available
      try {
        await supabase.functions.invoke('branded-email-send', {
          body: {
            tenant_id: prop.tenant_id,
            to: email,
            subject: `Your verification code for Proposal #${prop.id.slice(0, 8)}`,
            html: `<p>Use this code to e-sign your proposal:</p>
                   <h1 style="letter-spacing:6px">${otp}</h1>
                   <p>This code expires in 10 minutes.</p>`,
          },
        });
      } catch (_) { /* email sending optional; OTP logged server-side */ }

      console.log(`[proposal-esign] OTP for ${identifier} = ${otp} (expires ${expiresAt})`);
      return json({ success: true, message: 'OTP sent' });
    }

    if (action === 'verify_and_sign') {
      const otp = String(body.otp || '');
      const signer_name = String(body.signer_name || '').trim();
      const signer_title = String(body.signer_title || '').trim() || null;
      const signature_image = String(body.signature_image || '');
      if (!/^\d{6}$/.test(otp)) return json({ error: 'Invalid OTP' }, 400);
      if (!signer_name) return json({ error: 'Signer name required' }, 400);

      const { data: tok } = await supabase
        .from('client_otp_tokens')
        .select('*')
        .eq('identifier', identifier)
        .eq('verified', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!tok?.salt) return json({ error: 'OTP expired or not found' }, 401);
      const provided = await hashOtp(otp, tok.salt);
      if (!safeEqual(provided, tok.otp_hash)) return json({ error: 'Invalid OTP' }, 401);

      await supabase.from('client_otp_tokens').update({ verified: true }).eq('id', tok.id);

      const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip');
      const ua = req.headers.get('user-agent');

      const { data: sig, error: sigErr } = await supabase
        .from('proposal_v2_signatures')
        .insert({
          proposal_id: prop.id, tenant_id: prop.tenant_id,
          party: 'customer', signer_name, signer_email: email, signer_title,
          signature_image, otp_verified: true,
          ip_address: ip, user_agent: ua,
        }).select().single();
      if (sigErr) throw sigErr;

      await supabase.from('proposals_v2').update({
        status: 'customer_accepted',
        accepted_at: new Date().toISOString(),
      }).eq('id', prop.id);

      await supabase.from('proposal_v2_workflow_events').insert({
        proposal_id: prop.id, tenant_id: prop.tenant_id,
        event_type: 'customer_signed', from_status: prop.status, to_status: 'customer_accepted',
        actor_name: signer_name, actor_email: email,
        notes: 'E-signature completed (OTP verified)',
        metadata: { signature_id: sig.id, ip, ua },
      });

      return json({ success: true, signature_id: sig.id });
    }

    return json({ error: 'Invalid action' }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error';
    console.error('[proposal-v2-esign]', msg);
    return json({ error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
