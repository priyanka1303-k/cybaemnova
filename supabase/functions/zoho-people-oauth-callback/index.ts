import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DC_ACCOUNTS: Record<string, string> = {
  com: 'https://accounts.zoho.com',
  in: 'https://accounts.zoho.in',
  eu: 'https://accounts.zoho.eu',
  'com.au': 'https://accounts.zoho.com.au',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state'); // base64(JSON({connectionId,dataCenter}))
    const error = url.searchParams.get('error');

    const html = (msg: string, ok: boolean) => `<!doctype html><html><body style="font-family:system-ui;padding:40px;text-align:center;">
      <h2 style="color:${ok ? '#0a7a3a' : '#b91c1c'}">${ok ? '✓ Zoho People Connected' : '✗ Zoho People Connection Failed'}</h2>
      <p>${msg}</p>
      <p style="color:#666">You can close this window.</p>
      <script>setTimeout(()=>{window.opener&&window.opener.postMessage({type:'zoho_oauth',ok:${ok}},'*');window.close();},1500);</script>
    </body></html>`;

    if (error) {
      return new Response(html(`Zoho returned: ${error}`, false), { headers: { 'Content-Type': 'text/html' } });
    }
    if (!code || !state) {
      return new Response(html('Missing authorization code or state.', false), { headers: { 'Content-Type': 'text/html' } });
    }

    const decoded = JSON.parse(atob(state)) as { connectionId: string; dataCenter: string };
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const { data: conn, error: cErr } = await supabase
      .from('zoho_people_connections')
      .select('*')
      .eq('id', decoded.connectionId)
      .single();

    if (cErr || !conn) return new Response(html('Connection not found.', false), { headers: { 'Content-Type': 'text/html' } });
    if (!conn.client_id || !conn.client_secret) {
      return new Response(html('Client credentials missing.', false), { headers: { 'Content-Type': 'text/html' } });
    }

    const accountsBase = DC_ACCOUNTS[decoded.dataCenter] || DC_ACCOUNTS.com;
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/zoho-people-oauth-callback`;

    const tokenRes = await fetch(`${accountsBase}/oauth/v2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: conn.client_id,
        client_secret: conn.client_secret,
        redirect_uri: redirectUri,
        code,
      }),
    });

    const tokenJson = await tokenRes.json();
    if (!tokenJson.access_token) {
      return new Response(html(`Token exchange failed: ${JSON.stringify(tokenJson)}`, false), { headers: { 'Content-Type': 'text/html' } });
    }

    const expiresAt = new Date(Date.now() + (tokenJson.expires_in || 3600) * 1000).toISOString();

    await supabase.from('zoho_people_connections').update({
      access_token: tokenJson.access_token,
      refresh_token: tokenJson.refresh_token ?? conn.refresh_token,
      token_expires_at: expiresAt,
      data_center: decoded.dataCenter,
      is_enabled: true,
      connection_status: 'connected',
      last_error: null,
    }).eq('id', conn.id);

    return new Response(html('Authorization successful. Syncing can now begin.', true), { headers: { 'Content-Type': 'text/html' } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(`Error: ${msg}`, { status: 500, headers: corsHeaders });
  }
});
