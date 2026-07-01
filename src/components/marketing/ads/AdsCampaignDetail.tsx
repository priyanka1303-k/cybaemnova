import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Sparkles, Pause, Play, Archive, Copy, Pencil } from 'lucide-react';
import { AdPlatform, platformLabel } from './types';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'performance', label: 'Performance' },
  { id: 'ad-groups', label: 'Ad Groups' },
  { id: 'keywords', label: 'Keywords' },
  { id: 'ads', label: 'Ads' },
  { id: 'audience', label: 'Audience' },
  { id: 'budget', label: 'Budget' },
  { id: 'landing', label: 'Landing Pages' },
  { id: 'forms', label: 'Lead Forms' },
  { id: 'tracking', label: 'Conversion' },
  { id: 'ai', label: 'AI Optimization' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
  { id: 'activity', label: 'Activity' },
];

const AdsCampaignDetail: React.FC<{ platform: AdPlatform }> = ({ platform }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: campaign, isLoading } = useQuery({
    queryKey: ['ad_campaign', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('ad_campaigns').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return <Skeleton className="h-96 rounded-xl" />;
  }

  if (!campaign) {
    return (
      <Card className="p-8 rounded-xl text-center">
        <p className="text-sm text-muted-foreground">Campaign not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate(`/marketing/ads/${platform}/campaigns`)} className="mt-4">
          Back to campaigns
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/marketing/ads/${platform}/campaigns`)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-foreground truncate">{campaign.name}</h1>
            <Badge variant="outline" className="capitalize">{campaign.status?.replace(/_/g, ' ')}</Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {platformLabel(platform)} · {campaign.campaign_type?.replace(/_/g, ' ')} · created {new Date(campaign.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm"><Pencil className="w-4 h-4 mr-2" /> Edit</Button>
          <Button variant="outline" size="sm"><Copy className="w-4 h-4 mr-2" /> Duplicate</Button>
          {campaign.status === 'active' ? (
            <Button variant="outline" size="sm"><Pause className="w-4 h-4 mr-2" /> Pause</Button>
          ) : (
            <Button size="sm"><Play className="w-4 h-4 mr-2" /> Activate</Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex flex-wrap h-auto justify-start bg-transparent border-b border-border/60 rounded-none p-0 gap-0">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 py-2 text-xs font-medium"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-4 rounded-xl">
              <h3 className="text-sm font-semibold mb-3">Campaign Info</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Type</dt><dd className="capitalize">{campaign.campaign_type?.replace(/_/g, ' ')}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Objective</dt><dd>{campaign.objective || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Bidding</dt><dd>{campaign.bidding_strategy || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Start</dt><dd>{campaign.start_date || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">End</dt><dd>{campaign.end_date || '—'}</dd></div>
              </dl>
            </Card>
            <Card className="p-4 rounded-xl">
              <h3 className="text-sm font-semibold mb-3">Budget</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Daily</dt><dd className="tabular-nums">${campaign.daily_budget || 0}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Monthly</dt><dd className="tabular-nums">${campaign.monthly_budget || 0}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Total</dt><dd className="tabular-nums">${campaign.total_budget || 0}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Currency</dt><dd>{campaign.currency_code}</dd></div>
              </dl>
            </Card>
            <Card className="p-4 rounded-xl bg-gradient-to-br from-primary/5 to-transparent">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold">Nova AI Health</h3>
              </div>
              <p className="text-3xl font-semibold">{campaign.ai_health_score || '—'}<span className="text-sm text-muted-foreground">/100</span></p>
              <p className="text-xs text-muted-foreground mt-2">AI recommendations arrive in Phase 5.</p>
            </Card>
          </div>
        </TabsContent>

        {TABS.filter((t) => t.id !== 'overview').map((t) => (
          <TabsContent key={t.id} value={t.id} className="mt-4">
            <Card className="p-10 rounded-xl border-dashed text-center">
              <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <h3 className="text-sm font-medium">{t.label} workspace</h3>
              <p className="text-xs text-muted-foreground mt-1">
                This section ships in the next phase — full functionality coming shortly.
              </p>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default AdsCampaignDetail;
