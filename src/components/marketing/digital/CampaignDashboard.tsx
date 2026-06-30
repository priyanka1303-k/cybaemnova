import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSocialPosts, useDMCampaigns } from '@/hooks/useDigitalMarketing';
import { BarChart3, Send, Users, TrendingUp, CheckCircle, Clock, XCircle, FileText } from 'lucide-react';

const CampaignDashboard: React.FC = () => {
  const { posts } = useSocialPosts();
  const { campaigns } = useDMCampaigns();

  const publishedPosts = posts.filter((p: any) => p.status === 'published');
  const scheduledPosts = posts.filter((p: any) => p.status === 'scheduled');
  const failedPosts = posts.filter((p: any) => p.status === 'failed');
  const draftPosts = posts.filter((p: any) => p.status === 'draft');

  const platformBreakdown = posts.reduce((acc: Record<string, number>, post: any) => {
    acc[post.platform] = (acc[post.platform] || 0) + 1;
    return acc;
  }, {});

  const activeCampaigns = campaigns.filter((c: any) => c.status === 'active');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold text-foreground tracking-tight">Marketing Dashboard</h2>
        <p className="text-sm text-muted-foreground">Overview of your digital marketing performance</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Posts Published', value: publishedPosts.length, Icon: CheckCircle, tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300' },
          { label: 'Scheduled', value: scheduledPosts.length, Icon: Clock, tint: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300' },
          { label: 'Drafts', value: draftPosts.length, Icon: FileText, tint: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300' },
          { label: 'Active Campaigns', value: activeCampaigns.length, Icon: BarChart3, tint: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300' },
        ].map(({ label, value, Icon, tint }) => (
          <Card key={label} className="border-border/60 rounded-xl shadow-[0_1px_2px_0_hsl(240_10%_4%/0.04)]">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
                  <p className="text-[22px] font-semibold tabular-nums mt-1 tracking-tight">{value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tint}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Platform Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" /> Posts by Platform
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(platformBreakdown).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No posts yet</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(platformBreakdown)
                  .sort(([, a], [, b]) => (b as number) - (a as number))
                  .map(([platform, count]) => (
                    <div key={platform} className="flex items-center justify-between">
                      <span className="text-sm font-medium capitalize">{platform}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary rounded-full h-2 transition-all"
                            style={{ width: `${((count as number) / posts.length) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8 text-right">{count as number}</span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> Campaign Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {campaigns.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No campaigns yet</p>
            ) : (
              <div className="space-y-3">
                {campaigns.slice(0, 5).map((campaign: any) => (
                  <div key={campaign.id} className="flex items-center justify-between border-b border-border pb-2 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{campaign.campaign_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{campaign.platform || 'Multi-platform'}</p>
                    </div>
                    <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                      {campaign.status || 'draft'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Failed Posts Alert */}
      {failedPosts.length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <XCircle className="w-4 h-4" /> Failed Posts ({failedPosts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {failedPosts.slice(0, 3).map((post: any) => (
                <div key={post.id} className="text-sm flex items-center gap-2">
                  <Badge variant="outline" className="text-xs capitalize">{post.platform}</Badge>
                  <span className="truncate">{post.content?.substring(0, 60)}...</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CampaignDashboard;
