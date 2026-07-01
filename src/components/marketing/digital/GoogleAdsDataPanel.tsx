import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface Account { id: string; account_name: string; external_account_id: string; currency_code: string | null; }
interface Campaign {
  id: string; name: string; status: string; campaign_type: string; bidding_strategy: string | null;
  daily_budget: number | null; currency_code: string | null; start_date: string | null; end_date: string | null;
  platform_config: { impressions?: number; clicks?: number; cost?: number; conversions?: number; synced_at?: string } | null;
}
interface Creative {
  id: string; campaign_id: string; external_ad_id: string; ad_format: string;
  headlines: string[] | null; descriptions: string[] | null; final_url: string | null; status: string;
  metadata: { ad_group_name?: string } | null;
}

const statusColor: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  paused: 'bg-amber-100 text-amber-700 border-amber-200',
  archived: 'bg-slate-100 text-slate-700 border-slate-200',
  draft: 'bg-blue-100 text-blue-700 border-blue-200',
};

interface Connection { id: string; display_name: string; status: string; }

const GoogleAdsDataPanel: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const [connections, setConnections] = useState<Connection[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<string>('');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [discovering, setDiscovering] = useState(false);

  const loadAccounts = async () => {
    if (!tenantId) return;
    const [{ data: conns }, { data }] = await Promise.all([
      supabase
        .from('ad_platform_connections')
        .select('id, display_name, status')
        .eq('tenant_id', tenantId)
        .eq('platform', 'google_ads'),
      supabase
        .from('ad_accounts')
        .select('id, account_name, external_account_id, currency_code')
        .eq('tenant_id', tenantId)
        .eq('platform', 'google_ads')
        .eq('is_manager', false)
        .order('account_name'),
    ]);
    setConnections((conns as any[]) || []);
    setAccounts(data || []);
    if (data?.length && !accountId) setAccountId(data[0].id);
  };

  const loadData = async () => {
    if (!accountId || !tenantId) return;
    setLoading(true);
    const [{ data: camps }, { data: ads }] = await Promise.all([
      supabase.from('ad_campaigns').select('*').eq('tenant_id', tenantId).eq('account_id', accountId).order('name'),
      supabase.from('ad_creatives').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    ]);
    setCampaigns((camps as any[]) || []);
    const campIds = new Set((camps || []).map((c: any) => c.id));
    setCreatives(((ads as any[]) || []).filter((a) => campIds.has(a.campaign_id)));
    setLoading(false);
  };

  useEffect(() => { loadAccounts(); /* eslint-disable-next-line */ }, [tenantId]);
  useEffect(() => { loadData(); /* eslint-disable-next-line */ }, [accountId]);

  // Listen for OAuth popup completion
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'google-ads-oauth' && e.data?.success) {
        toast.success('Google account connected. Discovering ad accounts…');
        setTimeout(() => discoverAccounts(), 500);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line
  }, [tenantId]);

  const connect = async () => {
    setConnecting(true);
    const { data, error } = await supabase.functions.invoke('google-ads-oauth-init', { body: {} });
    setConnecting(false);
    if (error || (data as any)?.error) {
      toast.error('Failed to start OAuth: ' + (error?.message || (data as any)?.error));
      return;
    }
    window.open((data as any).auth_url, 'google-ads-oauth', 'width=520,height=680');
  };

  const discoverAccounts = async () => {
    await loadAccounts();
    const conns = await supabase
      .from('ad_platform_connections')
      .select('id')
      .eq('tenant_id', tenantId!)
      .eq('platform', 'google_ads')
      .limit(1);
    const connId = conns.data?.[0]?.id;
    if (!connId) { toast.error('No Google connection found. Click Connect first.'); return; }
    setDiscovering(true);
    const { data, error } = await supabase.functions.invoke('google-ads-accounts', {
      body: { connection_id: connId, action: 'link' },
    });
    setDiscovering(false);
    if (error || (data as any)?.error) {
      toast.error('Discover failed: ' + (error?.message || (data as any)?.error));
      return;
    }
    toast.success(`Linked ${(data as any).count} account(s)`);
    await loadAccounts();
  };

  const sync = async () => {
    if (!accountId) { toast.error('Select an account first'); return; }
    setSyncing(true);
    const { data, error } = await supabase.functions.invoke('google-ads-sync-campaigns', {
      body: { account_id: accountId, days: 30 },
    });
    setSyncing(false);
    if (error || (data as any)?.error) {
      toast.error('Sync failed: ' + (error?.message || (data as any)?.error));
      return;
    }
    toast.success(`Synced ${(data as any).campaigns_synced} campaigns, ${(data as any).ads_synced} ads`);
    await loadData();
  };

  const currency = accounts.find((a) => a.id === accountId)?.currency_code || 'INR';
  const fmt = useMemo(() => new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }), [currency]);
  const num = new Intl.NumberFormat('en-IN');

  const creativesByCampaign = useMemo(() => {
    const m = new Map<string, Creative[]>();
    for (const c of creatives) {
      const arr = m.get(c.campaign_id) || [];
      arr.push(c);
      m.set(c.campaign_id, arr);
    }
    return m;
  }, [creatives]);

  const totals = useMemo(() => {
    let impressions = 0, clicks = 0, cost = 0, conversions = 0;
    for (const c of campaigns) {
      const m = c.platform_config || {};
      impressions += m.impressions || 0;
      clicks += m.clicks || 0;
      cost += m.cost || 0;
      conversions += m.conversions || 0;
    }
    const ctr = impressions ? (clicks / impressions) * 100 : 0;
    const cpc = clicks ? cost / clicks : 0;
    const cpa = conversions ? cost / conversions : 0;
    const activeCount = campaigns.filter((c) => c.status === 'active').length;
    return { impressions, clicks, cost, conversions, ctr, cpc, cpa, activeCount };
  }, [campaigns]);

  if (!accounts.length) {
    const hasConnection = connections.length > 0;
    return (
      <div className="p-8 text-center max-w-lg mx-auto space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">Connect Google Ads API</h3>
          <p className="text-sm text-muted-foreground">
            {hasConnection
              ? 'Your Google account is connected but no ad accounts are linked yet. Discover them below.'
              : 'The webhook only receives Lead Form leads. To view live campaigns, ads, budgets and metrics, connect the Google Ads API via OAuth.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          {!hasConnection && (
            <Button onClick={connect} disabled={connecting}>
              {connecting ? 'Starting…' : 'Connect Google Ads'}
            </Button>
          )}
          {hasConnection && (
            <Button onClick={discoverAccounts} disabled={discovering}>
              <RefreshCw className={`h-4 w-4 mr-1.5 ${discovering ? 'animate-spin' : ''}`} />
              {discovering ? 'Discovering…' : 'Discover accounts'}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Requires a Google Ads <b>Developer Token</b> configured on the server.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-[22px] font-semibold text-foreground">Google Ads Data</h2>
          <p className="text-sm text-muted-foreground mt-1">Live campaigns, ads, budgets, and performance from your Google Ads account.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Select account" /></SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>{a.account_name} ({a.external_account_id})</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={sync} disabled={syncing} className="gap-1.5">
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing…' : 'Sync now'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Active', value: num.format(totals.activeCount), sub: `${campaigns.length} total` },
          { label: 'Impressions', value: num.format(totals.impressions) },
          { label: 'Clicks', value: num.format(totals.clicks) },
          { label: 'CTR', value: `${totals.ctr.toFixed(2)}%` },
          { label: 'Spend', value: fmt.format(totals.cost) },
          { label: 'Avg CPC', value: fmt.format(Math.round(totals.cpc)) },
          { label: 'Conversions', value: num.format(Math.round(totals.conversions)) },
          { label: 'CPA', value: totals.cpa ? fmt.format(Math.round(totals.cpa)) : '—' },
        ].map((k) => (
          <Card key={k.label} className="rounded-xl">
            <CardContent className="p-3">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k.label}</div>
              <div className="text-[22px] font-semibold text-foreground leading-tight mt-0.5">{k.value}</div>
              {k.sub && <div className="text-[11px] text-muted-foreground">{k.sub}</div>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="campaigns">
        <TabsList>
          <TabsTrigger value="campaigns">Campaigns ({campaigns.length})</TabsTrigger>
          <TabsTrigger value="ads">Ads ({creatives.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Campaigns (last 30 days)</CardTitle>
              <CardDescription>Details, budget, status and performance metrics.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Daily Budget</TableHead>
                    <TableHead className="text-right">Impr.</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">Spend</TableHead>
                    <TableHead className="text-right">Conv.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Loading…</TableCell></TableRow>
                  )}
                  {!loading && !campaigns.length && (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No campaigns yet. Click <b>Sync now</b> to pull from Google Ads.</TableCell></TableRow>
                  )}
                  {campaigns.map((c) => {
                    const m = c.platform_config || {};
                    return (
                      <TableRow key={c.id}>
                        <TableCell>
                          <div className="font-medium">{c.name}</div>
                          <div className="text-xs text-muted-foreground">{c.bidding_strategy || '—'}</div>
                        </TableCell>
                        <TableCell className="capitalize text-sm">{c.campaign_type?.replace('_', ' ')}</TableCell>
                        <TableCell><Badge variant="outline" className={statusColor[c.status] || ''}>{c.status}</Badge></TableCell>
                        <TableCell className="text-right">{c.daily_budget ? fmt.format(c.daily_budget) : '—'}</TableCell>
                        <TableCell className="text-right">{num.format(m.impressions || 0)}</TableCell>
                        <TableCell className="text-right">{num.format(m.clicks || 0)}</TableCell>
                        <TableCell className="text-right">{fmt.format(m.cost || 0)}</TableCell>
                        <TableCell className="text-right">{num.format(Math.round(m.conversions || 0))}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ads" className="mt-4 space-y-4">
          {loading && <div className="p-8 text-center text-muted-foreground">Loading…</div>}
          {!loading && !creatives.length && (
            <div className="p-8 text-center text-muted-foreground">No ads yet. Click <b>Sync now</b>.</div>
          )}
          {campaigns.map((c) => {
            const list = creativesByCampaign.get(c.id) || [];
            if (!list.length) return null;
            return (
              <Card key={c.id}>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    {c.name}
                    <Badge variant="outline" className={statusColor[c.status] || ''}>{c.status}</Badge>
                  </CardTitle>
                  <CardDescription>{list.length} ad{list.length > 1 ? 's' : ''}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {list.map((ad) => (
                    <div key={ad.id} className="rounded-lg border border-border p-3 bg-muted/20">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">{ad.ad_format}</Badge>
                          <Badge variant="outline" className={statusColor[ad.status] || ''}>{ad.status}</Badge>
                          {ad.metadata?.ad_group_name && (
                            <span className="text-xs text-muted-foreground">Ad group: {ad.metadata.ad_group_name}</span>
                          )}
                        </div>
                        {ad.final_url && (
                          <a href={ad.final_url} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1">
                            Visit <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {ad.headlines?.length ? (
                        <div className="mb-2">
                          <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Headlines</div>
                          <div className="flex flex-wrap gap-1.5">
                            {ad.headlines.map((h, i) => (
                              <span key={i} className="text-xs px-2 py-1 rounded bg-background border border-border">{h}</span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {ad.descriptions?.length ? (
                        <div>
                          <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Descriptions</div>
                          <ul className="text-sm space-y-1">
                            {ad.descriptions.map((d, i) => (
                              <li key={i} className="text-foreground">• {d}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GoogleAdsDataPanel;
