import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DC_ACCOUNTS: Record<string, string> = {
  com: 'https://accounts.zoho.com', in: 'https://accounts.zoho.in',
  eu: 'https://accounts.zoho.eu', 'com.au': 'https://accounts.zoho.com.au',
};
const DC_API: Record<string, string> = {
  com: 'https://people.zoho.com', in: 'https://people.zoho.in',
  eu: 'https://people.zoho.eu', 'com.au': 'https://people.zoho.com.au',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const { connectionId } = await req.json();
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: conn, error } = await supabase.from('zoho_people_connections').select('*').eq('id', connectionId).single();
    if (error || !conn) throw new Error('Connection not found');
    if (!conn.refresh_token) throw new Error('Not connected. Complete OAuth first.');

    // refresh
    const accountsBase = DC_ACCOUNTS[conn.data_center] || DC_ACCOUNTS.com;
    const tr = await fetch(`${accountsBase}/oauth/v2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: conn.client_id, client_secret: conn.client_secret,
        refresh_token: conn.refresh_token,
      }),
    });
    const tj = await tr.json();
    if (!tj.access_token) throw new Error(`Refresh failed: ${JSON.stringify(tj)}`);

    const apiBase = DC_API[conn.data_center] || DC_API.com;
    const r = await fetch(`${apiBase}/api/forms/employee/getRecords?sIndex=1&limit=1`, {
      headers: { Authorization: `Zoho-oauthtoken ${tj.access_token}` },
    });
    const ok = r.ok;
    const body = await r.text();

    await supabase.from('zoho_people_connections').update({
      access_token: tj.access_token,
      token_expires_at: new Date(Date.now() + (tj.expires_in || 3600) * 1000).toISOString(),
      connection_status: ok ? 'connected' : 'error',
      last_error: ok ? null : body.slice(0, 500),
    }).eq('id', conn.id);

    return new Response(JSON.stringify({ success: ok, message: ok ? 'Zoho People connection healthy' : `API error: ${body.slice(0,200)}` }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ success: false, message: msg }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
