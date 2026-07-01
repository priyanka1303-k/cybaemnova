import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Sparkles, Link2, AlertCircle } from 'lucide-react';
import AdsKpiCards, { KpiTotals } from './AdsKpiCards';
import AdsCharts from './AdsCharts';
import { useAdCampaigns, useAdConnections, useAdDailyMetrics } from './useAdsData';
import { AdPlatform, platformLabel } from './types';

const AdsPlatformDashboard: React.FC<{ platform: AdPlatform }> = ({ platform }) => {
  const navigate = useNavigate();
  const { data: campaigns = [], isLoading: cLoading } = useAdCampaigns(platform);
  const { data: daily = [], isLoading: dLoading } = useAdDailyMetrics(platform, 30);
  const { data: connections = [] } = useAdConnections();

  const isConnected = connections.some((c: any) => c.platform === platform && c.status === 'connected');

  const totals: KpiTotals = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 8) + '01';
    const active = campaigns.filter((c: any) => c.status === 'active');
    const drafts = campaigns.filter((c: any) => c.status === 'draft');
    const totalSpend = daily.reduce((s: number, r: any) => s + Number(r.spend || 0), 0);
    const todaySpend = daily.filter((r: any) => r.metric_date === today).reduce((s: number, r: any) => s + Number(r.spend || 0), 0);
    const monthlyBudget = campaigns.reduce((s: number, c: any) => s + Number(c.monthly_budget || 0), 0);
    const clicks = daily.reduce((s: number, r: any) => s + Number(r.clicks || 0), 0);
    const impressions = daily.reduce((s: number, r: any) => s + Number(r.impressions || 0), 0);
    const conversions = daily.reduce((s: number, r: any) => s + Number(r.conversions || 0), 0);
    const revenue = daily.reduce((s: number, r: any) => s + Number(r.revenue || 0), 0);
    return {
      totalCampaigns: campaigns.length,
      activeCampaigns: active.length,
      draftCampaigns: drafts.length,
      totalSpend,
      todaySpend,
      monthlyBudget,
      clicks,
      impressions,
      ctr: impressions > 0 ? clicks / impressions : 0,
      cpc: clicks > 0 ? totalSpend / clicks : 0,
      cpa: conversions > 0 ? totalSpend / conversions : 0,
      conversions,
      leads: conversions,
      revenue,
      roas: totalSpend > 0 ? revenue / totalSpend : 0,
    };
  }, [campaigns, daily]);

  const isLoading = cLoading || dLoading;

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{platformLabel(platform)} Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage campaigns, budgets, keywords, and creatives in one unified workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/marketing/ads/integrations')}>
            <Link2 className="w-4 h-4 mr-2" /> Integrations
          </Button>
          <Button size="sm" onClick={() => navigate(`/marketing/ads/${platform}/campaigns/new`)}>
            <Plus className="w-4 h-4 mr-2" /> New Campaign
          </Button>
        </div>
      </div>

      {/* Not connected banner */}
      {!isConnected && (
        <Card className="p-4 rounded-xl border border-amber-200/60 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                {platformLabel(platform)} account not connected
              </p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                Connect your ad account to sync live spend, clicks, conversions, and campaigns automatically. You can still build campaigns manually in the meantime.
              </p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate('/marketing/ads/integrations')}>
                Connect {platformLabel(platform)}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 15 }).map((_, i) => (
            <Skeleton key={i} className="h-[86px] rounded-xl" />
          ))}
        </div>
      ) : (
        <AdsKpiCards totals={totals} />
      )}

      {/* Charts */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[260px] rounded-xl" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card className="p-10 rounded-xl border border-dashed border-border/60 text-center">
          <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-medium text-foreground mb-1">No campaigns yet</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
            Create your first {platformLabel(platform)} campaign with our step-by-step wizard — Nova AI helps with keywords, headlines, and budget recommendations.
          </p>
          <Button onClick={() => navigate(`/marketing/ads/${platform}/campaigns/new`)}>
            <Plus className="w-4 h-4 mr-2" /> Create Campaign
          </Button>
        </Card>
      ) : (
        <AdsCharts daily={daily as any} campaigns={campaigns as any} />
      )}
    </div>
  );
};

export default AdsPlatformDashboard;
