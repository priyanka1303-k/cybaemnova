import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle2, XCircle, Link2, ExternalLink, RefreshCcw, Loader2, Building2 } from 'lucide-react';
import { useAdConnections } from './useAdsData';
import { PLATFORMS } from './types';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

const AdsIntegrations: React.FC = () => {
  const { data: connections = [] } = useAdConnections();
  const queryClient = useQueryClient();
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [accountsDialogOpen, setAccountsDialogOpen] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accounts, setAccounts] = useState<Array<{ external_account_id: string; account_name: string; currency_code?: string | null; is_manager?: boolean }>>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(new Set());
  const [activeConnectionId, setActiveConnectionId] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);

  const googleConn = (connections as any[]).find((c) => c.platform === 'google_ads' && c.status === 'connected');

  const connectGoogle = async () => {
    setConnectingGoogle(true);
    try {
      const { data, error } = await supabase.functions.invoke('google-ads-oauth-init', {
        body: { redirect_to: window.location.href },
      });
      if (error) throw error;
      const authUrl = (data as any)?.auth_url;
      if (!authUrl) throw new Error('No auth URL returned');

      const popup = window.open(authUrl, 'google_ads_oauth', 'width=520,height=680,menubar=no,toolbar=no');
      if (!popup) {
        toast.error('Please allow popups to connect Google Ads');
        return;
      }

      // Poll for popup close and refresh connections
      const listener = (event: MessageEvent) => {
        if (event.data?.type === 'google-ads-oauth') {
          if (event.data.success) {
            toast.success('Google Ads connected');
            queryClient.invalidateQueries({ queryKey: ['ad_platform_connections'] });
          } else {
            toast.error('Google Ads connection failed');
          }
          window.removeEventListener('message', listener);
        }
      };
      window.addEventListener('message', listener);

      const poll = setInterval(() => {
        if (popup.closed) {
          clearInterval(poll);
          queryClient.invalidateQueries({ queryKey: ['ad_platform_connections'] });
          window.removeEventListener('message', listener);
        }
      }, 800);
    } catch (e: any) {
      toast.error(e.message || 'Failed to start OAuth flow');
    } finally {
      setConnectingGoogle(false);
    }
  };

  const openAccountsDialog = async (connectionId: string) => {
    setActiveConnectionId(connectionId);
    setAccountsDialogOpen(true);
    setLoadingAccounts(true);
    setAccounts([]);
    setSelectedAccounts(new Set());
    try {
      const { data, error } = await supabase.functions.invoke('google-ads-accounts', {
        body: { connection_id: connectionId, action: 'list' },
      });
      if (error) throw error;
      const list = (data as any)?.accounts || [];
      setAccounts(list);
      // Preselect all non-manager accounts
      setSelectedAccounts(new Set(list.filter((a: any) => !a.is_manager).map((a: any) => a.external_account_id)));
    } catch (e: any) {
      toast.error(e.message || 'Failed to fetch accounts');
    } finally {
      setLoadingAccounts(false);
    }
  };

  const linkSelected = async () => {
    if (!activeConnectionId) return;
    setLinking(true);
    try {
      const { error } = await supabase.functions.invoke('google-ads-accounts', {
        body: { connection_id: activeConnectionId, action: 'link' },
      });
      if (error) throw error;
      toast.success(`Linked ${selectedAccounts.size} account${selectedAccounts.size === 1 ? '' : 's'}`);
      setAccountsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['ad_platform_connections'] });
    } catch (e: any) {
      toast.error(e.message || 'Failed to link accounts');
    } finally {
      setLinking(false);
    }
  };

  const disconnect = async (connectionId: string) => {
    if (!confirm('Disconnect this Google Ads account? Existing campaign data will remain.')) return;
    const { error } = await supabase
      .from('ad_platform_connections')
      .update({ status: 'disconnected' })
      .eq('id', connectionId);
    if (error) toast.error(error.message);
    else {
      toast.success('Disconnected');
      queryClient.invalidateQueries({ queryKey: ['ad_platform_connections'] });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ad Platform Integrations</h1>
        <p className="text-sm text-muted-foreground">Connect your advertising accounts to sync live campaigns, spend, clicks, and conversions.</p>
      </div>

      {/* Connected Google Ads accounts */}
      {googleConn && (
        <Card className="p-5 rounded-xl border border-border/60">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Connected Google Ads accounts</h2>
              <p className="text-xs text-muted-foreground">Each linked ad account can be attached to campaigns and metrics.</p>
            </div>
            <Button variant="outline" size="sm" onClick={connectGoogle} disabled={connectingGoogle}>
              <Link2 className="w-4 h-4 mr-2" /> Add another Google account
            </Button>
          </div>
          <div className="space-y-2">
            {(connections as any[])
              .filter((c) => c.platform === 'google_ads' && c.status === 'connected')
              .map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-semibold shrink-0" style={{ backgroundColor: '#4285F4' }}>G</div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.display_name || c.external_account_id}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {(c.ad_accounts?.length || 0)} ad account{c.ad_accounts?.length === 1 ? '' : 's'} linked · connected {new Date(c.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openAccountsDialog(c.id)}>
                      <Building2 className="w-4 h-4 mr-2" /> Manage accounts
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => disconnect(c.id)}>
                      Disconnect
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Platform grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLATFORMS.map((p) => {
          const conn = (connections as any[]).find((c) => c.platform === p.id && c.status === 'connected');
          const isConnected = !!conn;
          return (
            <Card key={p.id} className="p-5 rounded-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-semibold" style={{ backgroundColor: p.color }}>
                    {p.short[0]}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{p.label}</h3>
                    {isConnected ? (
                      <Badge variant="outline" className="mt-1 bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="mt-1 text-muted-foreground">
                        <XCircle className="w-3 h-3 mr-1" /> Not connected
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-4 min-h-[32px]">
                {p.id === 'google_ads' && 'OAuth + Developer Token. Syncs accounts, campaigns, keywords, spend, clicks, conversions.'}
                {p.id === 'meta' && 'Facebook & Instagram Ads via Meta Marketing API.'}
                {p.id === 'linkedin' && 'LinkedIn Marketing Solutions — B2B lead gen forms + campaigns.'}
                {p.id === 'microsoft' && 'Microsoft Advertising (Bing) — search & audience network.'}
                {p.id === 'x' && 'X (Twitter) Ads — promoted tweets and campaigns.'}
                {p.id === 'tiktok' && 'TikTok for Business Marketing API.'}
                {p.id === 'youtube' && 'YouTube Ads via Google Ads API.'}
              </p>
              {p.id === 'google_ads' ? (
                <Button
                  variant={isConnected ? 'outline' : 'default'}
                  size="sm"
                  className="w-full"
                  onClick={connectGoogle}
                  disabled={connectingGoogle}
                >
                  {connectingGoogle ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}
                  {isConnected ? 'Connect another account' : 'Connect with Google'}
                </Button>
              ) : p.available ? (
                <Button variant="outline" size="sm" className="w-full" disabled>
                  Coming soon
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="w-full" disabled>
                  Coming soon
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-5 rounded-xl border-dashed">
        <div className="flex items-start gap-3">
          <ExternalLink className="w-5 h-5 text-primary mt-0.5" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold">Legacy Google Ads Lead Webhook</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Your existing webhook for Lead Form Extension submissions is still active. It now also captures campaign, ad group, keyword, device, location, and GCLID attribution and deduplicates by Google's Lead ID.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => (window.location.href = '/marketing/google-ads')}>
              Manage legacy webhook
            </Button>
          </div>
        </div>
      </Card>

      {/* Accounts dialog */}
      <Dialog open={accountsDialogOpen} onOpenChange={setAccountsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Google Ads accounts</DialogTitle>
          </DialogHeader>
          <div className="min-h-[240px] max-h-[60vh] overflow-auto">
            {loadingAccounts ? (
              <div className="flex flex-col items-center justify-center py-10 text-sm text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mb-2" />
                Fetching accessible customers…
              </div>
            ) : accounts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No accessible accounts. Ensure the Google user has access, and that a Developer Token is configured.
              </p>
            ) : (
              <div className="space-y-1">
                {accounts.map((a) => (
                  <label
                    key={a.external_account_id}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 cursor-pointer border border-transparent hover:border-border"
                  >
                    <Checkbox
                      checked={selectedAccounts.has(a.external_account_id)}
                      onCheckedChange={(v) => {
                        setSelectedAccounts((prev) => {
                          const s = new Set(prev);
                          if (v) s.add(a.external_account_id);
                          else s.delete(a.external_account_id);
                          return s;
                        });
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.account_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        ID {a.external_account_id}
                        {a.currency_code ? ` · ${a.currency_code}` : ''}
                        {a.is_manager ? ' · Manager account (MCC)' : ''}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAccountsDialogOpen(false)}>Cancel</Button>
            <Button onClick={linkSelected} disabled={linking || selectedAccounts.size === 0}>
              {linking ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCcw className="w-4 h-4 mr-2" />}
              Link {selectedAccounts.size} account{selectedAccounts.size === 1 ? '' : 's'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdsIntegrations;
