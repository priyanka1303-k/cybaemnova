import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SCOPES = ['https://www.googleapis.com/auth/adwords'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } },
    );

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'Unauthorized' }, 401);

    const { redirect_to } = (await req.json().catch(() => ({}))) as { redirect_to?: string };

    // Resolve tenant
    const { data: profile } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (!profile?.tenant_id) return json({ error: 'Tenant not found' }, 400);

    const clientId = Deno.env.get('GOOGLE_ADS_CLIENT_ID');
    if (!clientId) return json({ error: 'GOOGLE_ADS_CLIENT_ID not configured' }, 500);

    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/google-ads-oauth-callback`;

    // Random state
    const state = crypto.randomUUID() + '-' + crypto.randomUUID();

    await supabase.from('ad_oauth_states').insert({
      state,
      tenant_id: profile.tenant_id,
      user_id: userData.user.id,
      platform: 'google_ads',
      redirect_to: redirect_to || null,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return json({ auth_url: authUrl, state });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('oauth-init error:', message);
    return json({ error: message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
