// Lists Google Ads accessible customer accounts and syncs them into ad_accounts.
// Requires the connection's refresh_token + a GOOGLE_ADS_DEVELOPER_TOKEN.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } },
    );
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return json({ error: 'Unauthorized' }, 401);

    const { connection_id, action } = (await req.json().catch(() => ({}))) as {
      connection_id?: string;
      action?: 'list' | 'link';
    };
    if (!connection_id) return json({ error: 'connection_id required' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: conn } = await admin
      .from('ad_platform_connections')
      .select('*')
      .eq('id', connection_id)
      .maybeSingle();
    if (!conn) return json({ error: 'Connection not found' }, 404);

    const devToken = Deno.env.get('GOOGLE_ADS_DEVELOPER_TOKEN');
    if (!devToken) return json({ error: 'GOOGLE_ADS_DEVELOPER_TOKEN not configured' }, 500);

    // Refresh access token if needed
    let accessToken = conn.access_token as string;
    const expiresAt = conn.token_expires_at ? new Date(conn.token_expires_at as string) : null;
    if (!expiresAt || expiresAt < new Date(Date.now() + 30_000)) {
      const refreshed = await refreshAccessToken(conn.refresh_token as string);
      if (!refreshed) return json({ error: 'Failed to refresh access token' }, 500);
      accessToken = refreshed.access_token;
      await admin
        .from('ad_platform_connections')
        .update({
          access_token: refreshed.access_token,
          token_expires_at: new Date(Date.now() + (refreshed.expires_in - 60) * 1000).toISOString(),
        })
        .eq('id', connection_id);
    }

    // Call Google Ads API: listAccessibleCustomers
    const listRes = await fetch(
      'https://googleads.googleapis.com/v17/customers:listAccessibleCustomers',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'developer-token': devToken,
        },
      },
    );

    if (!listRes.ok) {
      const t = await listRes.text();
      console.error('listAccessibleCustomers failed', listRes.status, t);
      return json({ error: `Google Ads API error: ${listRes.status}`, detail: t }, 502);
    }

    const list = (await listRes.json()) as { resourceNames?: string[] };
    const customerIds = (list.resourceNames || []).map((rn) => rn.replace('customers/', ''));

    // Fetch details for each via GAQL
    const accounts: Array<{
      external_account_id: string;
      account_name: string;
      currency_code: string | null;
      timezone: string | null;
      is_manager: boolean;
    }> = [];

    for (const cid of customerIds) {
      const q = `SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.manager FROM customer LIMIT 1`;
      try {
        const detailRes = await fetch(
          `https://googleads.googleapis.com/v17/customers/${cid}/googleAds:search`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'developer-token': devToken,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: q }),
          },
        );
        if (!detailRes.ok) {
          accounts.push({
            external_account_id: cid,
            account_name: `Customer ${cid}`,
            currency_code: null,
            timezone: null,
            is_manager: false,
          });
          continue;
        }
        const d = await detailRes.json();
        const row = d.results?.[0]?.customer;
        accounts.push({
          external_account_id: cid,
          account_name: row?.descriptiveName || `Customer ${cid}`,
          currency_code: row?.currencyCode || null,
          timezone: row?.timeZone || null,
          is_manager: !!row?.manager,
        });
      } catch (_) {
        accounts.push({
          external_account_id: cid,
          account_name: `Customer ${cid}`,
          currency_code: null,
          timezone: null,
          is_manager: false,
        });
      }
    }

    if (action === 'link') {
      // Sync all discovered accounts into ad_accounts
      for (const a of accounts) {
        const { data: existing } = await admin
          .from('ad_accounts')
          .select('id')
          .eq('tenant_id', conn.tenant_id)
          .eq('platform', 'google_ads')
          .eq('external_account_id', a.external_account_id)
          .maybeSingle();
        if (existing) {
          await admin
            .from('ad_accounts')
            .update({
              account_name: a.account_name,
              currency_code: a.currency_code,
              timezone: a.timezone,
              is_manager: a.is_manager,
              status: 'active',
            })
            .eq('id', existing.id);
        } else {
          await admin.from('ad_accounts').insert({
            tenant_id: conn.tenant_id,
            connection_id,
            platform: 'google_ads',
            external_account_id: a.external_account_id,
            account_name: a.account_name,
            currency_code: a.currency_code,
            timezone: a.timezone,
            is_manager: a.is_manager,
            status: 'active',
          });
        }
      }
    }

    return json({ accounts, count: accounts.length });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('accounts error:', message);
    return json({ error: message }, 500);
  }
});

async function refreshAccessToken(refreshToken: string) {
  const clientId = Deno.env.get('GOOGLE_ADS_CLIENT_ID');
  const clientSecret = Deno.env.get('GOOGLE_ADS_CLIENT_SECRET');
  if (!clientId || !clientSecret || !refreshToken) return null;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  return (await res.json()) as { access_token: string; expires_in: number };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
