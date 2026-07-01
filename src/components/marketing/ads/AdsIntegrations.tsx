import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Link2, ExternalLink } from 'lucide-react';
import { useAdConnections } from './useAdsData';
import { PLATFORMS } from './types';
import { toast } from 'sonner';

const AdsIntegrations: React.FC = () => {
  const { data: connections = [] } = useAdConnections();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ad Platform Integrations</h1>
        <p className="text-sm text-muted-foreground">Connect your advertising accounts to sync live campaigns, spend, clicks, and conversions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLATFORMS.map((p) => {
          const conn = (connections as any[]).find((c) => c.platform === p.id);
          const isConnected = !!conn && conn.status === 'connected';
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
                {p.id === 'google_ads' && 'OAuth + Developer Token required. Syncs campaigns, keywords, spend, clicks.'}
                {p.id === 'meta' && 'Facebook & Instagram Ads. Meta Marketing API integration.'}
                {p.id === 'linkedin' && 'LinkedIn Marketing Solutions. B2B lead gen forms + campaigns.'}
                {p.id === 'microsoft' && 'Microsoft Advertising (Bing). Search & audience network.'}
                {p.id === 'x' && 'X (Twitter) Ads API for promoted tweets and campaigns.'}
                {p.id === 'tiktok' && 'TikTok for Business Marketing API.'}
                {p.id === 'youtube' && 'YouTube Ads via Google Ads API.'}
              </p>
              {p.available ? (
                <Button
                  variant={isConnected ? 'outline' : 'default'}
                  size="sm"
                  className="w-full"
                  onClick={() => toast.info('OAuth flow ships in Phase 3 — I\'ll ask for your Google Ads Developer Token then.')}
                >
                  <Link2 className="w-4 h-4 mr-2" />
                  {isConnected ? 'Reconnect' : 'Connect'}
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
            <h3 className="text-sm font-semibold">Existing Google Ads Lead Webhook</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Your existing webhook for capturing Lead Form Extension submissions is still active and mirrors leads into both CRM and Marketing Leads. It will continue to work alongside the new OAuth-based sync.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => (window.location.href = '/marketing/google-ads')}>
              Manage legacy webhook
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdsIntegrations;
