// Syncs Google Ads campaigns, ad groups, and ads into ad_campaigns / ad_creatives.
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

    const body = (await req.json().catch(() => ({}))) as {
      account_id?: string;
      days?: number;
    };
    if (!body.account_id) return json({ error: 'account_id required' }, 400);
    const days = Math.min(Math.max(body.days || 30, 1), 365);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: account } = await admin
      .from('ad_accounts')
      .select('*')
      .eq('id', body.account_id)
      .maybeSingle();
    if (!account) return json({ error: 'Account not found' }, 404);

    const { data: conn } = await admin
      .from('ad_platform_connections')
      .select('*')
      .eq('id', account.connection_id)
      .maybeSingle();
    if (!conn) return json({ error: 'Connection not found' }, 404);

    const devToken = Deno.env.get('GOOGLE_ADS_DEVELOPER_TOKEN');
    if (!devToken) return json({ error: 'GOOGLE_ADS_DEVELOPER_TOKEN not configured' }, 500);

    // Refresh token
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
        .eq('id', account.connection_id);
    }

    const customerId = account.external_account_id as string;
    const gaqlHeaders: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      'developer-token': devToken,
      'Content-Type': 'application/json',
    };
    // If account has a manager parent, we may need login-customer-id; try metadata
    const loginCid = (conn.metadata as { login_customer_id?: string } | null)?.login_customer_id;
    if (loginCid) gaqlHeaders['login-customer-id'] = loginCid.replace(/-/g, '');

    // 1) Campaigns with metrics
    const campaignQuery = `
      SELECT
        campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type,
        campaign.bidding_strategy_type, campaign.start_date, campaign.end_date,
        campaign_budget.amount_micros,
        metrics.impressions, metrics.clicks, metrics.cost_micros,
        metrics.conversions, metrics.ctr, metrics.average_cpc
      FROM campaign
      WHERE segments.date DURING LAST_${days}_DAYS
      ORDER BY metrics.impressions DESC
      LIMIT 500`;

    const campaignRes = await gaql(customerId, campaignQuery, gaqlHeaders);
    if (!campaignRes.ok) return json({ error: 'Campaign query failed', detail: campaignRes.error }, 502);

    const aggregated = new Map<string, any>();
    for (const r of campaignRes.results) {
      const cid = String(r.campaign?.id);
      if (!aggregated.has(cid)) {
        aggregated.set(cid, {
          external_campaign_id: cid,
          name: r.campaign?.name,
          status: mapStatus(r.campaign?.status),
          campaign_type: mapType(r.campaign?.advertisingChannelType),
          bidding_strategy: r.campaign?.biddingStrategyType,
          start_date: r.campaign?.startDate || null,
          end_date: r.campaign?.endDate || null,
          daily_budget: r.campaignBudget?.amountMicros ? Number(r.campaignBudget.amountMicros) / 1_000_000 : null,
          impressions: 0, clicks: 0, cost: 0, conversions: 0,
        });
      }
      const agg = aggregated.get(cid);
      agg.impressions += Number(r.metrics?.impressions || 0);
      agg.clicks += Number(r.metrics?.clicks || 0);
      agg.cost += Number(r.metrics?.costMicros || 0) / 1_000_000;
      agg.conversions += Number(r.metrics?.conversions || 0);
    }

    const campaignIdMap = new Map<string, string>(); // external → internal uuid
    for (const c of aggregated.values()) {
      const { data: existing } = await admin
        .from('ad_campaigns')
        .select('id')
        .eq('tenant_id', account.tenant_id)
        .eq('account_id', account.id)
        .eq('external_campaign_id', c.external_campaign_id)
        .maybeSingle();

      const payload = {
        tenant_id: account.tenant_id,
        account_id: account.id,
        platform: 'google_ads' as const,
        external_campaign_id: c.external_campaign_id,
        name: c.name,
        status: c.status,
        campaign_type: c.campaign_type,
        bidding_strategy: c.bidding_strategy,
        daily_budget: c.daily_budget,
        start_date: c.start_date,
        end_date: c.end_date,
        currency_code: account.currency_code,
        platform_config: {
          impressions: c.impressions,
          clicks: c.clicks,
          cost: c.cost,
          conversions: c.conversions,
          synced_at: new Date().toISOString(),
        },
      };

      if (existing) {
        await admin.from('ad_campaigns').update(payload).eq('id', existing.id);
        campaignIdMap.set(c.external_campaign_id, existing.id);
      } else {
        const { data: inserted } = await admin
          .from('ad_campaigns')
          .insert(payload)
          .select('id')
          .single();
        if (inserted) campaignIdMap.set(c.external_campaign_id, inserted.id);
      }
    }

    // 2) Ads (ad_group_ad)
    const adsQuery = `
      SELECT
        campaign.id,
        ad_group.id, ad_group.name,
        ad_group_ad.ad.id, ad_group_ad.ad.type, ad_group_ad.ad.final_urls,
        ad_group_ad.ad.responsive_search_ad.headlines,
        ad_group_ad.ad.responsive_search_ad.descriptions,
        ad_group_ad.ad.expanded_text_ad.headline_part1,
        ad_group_ad.ad.expanded_text_ad.headline_part2,
        ad_group_ad.ad.expanded_text_ad.description,
        ad_group_ad.status
      FROM ad_group_ad
      WHERE ad_group_ad.status != 'REMOVED'
      LIMIT 500`;

    const adsRes = await gaql(customerId, adsQuery, gaqlHeaders);
    let adsSynced = 0;
    if (adsRes.ok) {
      for (const r of adsRes.results) {
        const extCid = String(r.campaign?.id);
        const campaignUuid = campaignIdMap.get(extCid);
        if (!campaignUuid) continue;
        const ad = r.adGroupAd?.ad || {};
        const rsa = ad.responsiveSearchAd;
        const eta = ad.expandedTextAd;
        const headlines = rsa?.headlines?.map((h: any) => h.text) ||
          (eta ? [eta.headlinePart1, eta.headlinePart2].filter(Boolean) : []);
        const descriptions = rsa?.descriptions?.map((d: any) => d.text) ||
          (eta ? [eta.description].filter(Boolean) : []);

        const external_ad_id = String(ad.id);
        const { data: existingAd } = await admin
          .from('ad_creatives')
          .select('id')
          .eq('tenant_id', account.tenant_id)
          .eq('campaign_id', campaignUuid)
          .eq('external_ad_id', external_ad_id)
          .maybeSingle();

        const adPayload = {
          tenant_id: account.tenant_id,
          campaign_id: campaignUuid,
          external_ad_id,
          ad_format: ad.type || 'RESPONSIVE_SEARCH_AD',
          headlines: headlines,
          descriptions: descriptions,
          final_url: ad.finalUrls?.[0] || null,
          status: mapStatus(r.adGroupAd?.status),
          metadata: {
            ad_group_id: r.adGroup?.id,
            ad_group_name: r.adGroup?.name,
          },
        };
        if (existingAd) {
          await admin.from('ad_creatives').update(adPayload).eq('id', existingAd.id);
        } else {
          await admin.from('ad_creatives').insert(adPayload);
        }
        adsSynced++;
      }
    }

    await admin
      .from('ad_platform_connections')
      .update({
        last_sync_at: new Date().toISOString(),
        last_sync_status: 'success',
        last_sync_error: null,
      })
      .eq('id', account.connection_id);

    return json({
      success: true,
      campaigns_synced: aggregated.size,
      ads_synced: adsSynced,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('sync-campaigns error:', message);
    return json({ error: message }, 500);
  }
});

async function gaql(customerId: string, query: string, headers: Record<string, string>) {
  const res = await fetch(
    `https://googleads.googleapis.com/v17/customers/${customerId.replace(/-/g, '')}/googleAds:search`,
    { method: 'POST', headers, body: JSON.stringify({ query }) },
  );
  if (!res.ok) {
    const t = await res.text();
    console.error('GAQL error', res.status, t);
    return { ok: false as const, error: t, results: [] as any[] };
  }
  const d = await res.json();
  return { ok: true as const, results: (d.results || []) as any[] };
}

function mapStatus(s?: string): 'active' | 'paused' | 'archived' | 'draft' {
  switch (s) {
    case 'ENABLED': return 'active';
    case 'PAUSED': return 'paused';
    case 'REMOVED': return 'archived';
    default: return 'draft';
  }
}

function mapType(t?: string): 'search' | 'display' | 'video' | 'shopping' | 'app' | 'discovery' | 'performance_max' {
  switch (t) {
    case 'SEARCH': return 'search';
    case 'DISPLAY': return 'display';
    case 'VIDEO': return 'video';
    case 'SHOPPING': return 'shopping';
    case 'MULTI_CHANNEL': return 'app';
    case 'DISCOVERY': return 'discovery';
    case 'PERFORMANCE_MAX': return 'performance_max';
    default: return 'search';
  }
}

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
