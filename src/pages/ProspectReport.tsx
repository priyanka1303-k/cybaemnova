import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useProspectDashboard } from '@/hooks/useProspectDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { UserSearch, Flame, Globe, GitBranch, TrendingUp, Phone, Users } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, FunnelChart, Funnel, LabelList } from 'recharts';
import ProspectTagWidget from '@/components/dashboard/widgets/ProspectTagWidget';

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--success))',
  'hsl(var(--warning))',
  'hsl(var(--destructive))',
  'hsl(var(--muted-foreground))',
  'hsl(220, 70%, 55%)',
  'hsl(280, 60%, 55%)',
  'hsl(30, 80%, 55%)',
];

const STATUS_LABELS: Record<string, string> = {
  not_called: 'Not Called',
  call_attempted: 'Call Attempted',
  contacted: 'Contacted',
  connected: 'Connected',
  interested: 'Interested',
  meeting_scheduled: 'Meeting Scheduled',
  proposal_sent: 'Proposal Sent',
  follow_up_required: 'Follow-up Required',
  mail_sent: 'Mail Sent',
  converted_to_lead: 'Converted',
  not_interested: 'Not Interested',
  do_not_call: 'Do Not Call',
};

const ProspectReport: React.FC = () => {
  const { data, isLoading } = useProspectDashboard();

  if (isLoading) {
    return (
      <MainLayout>
        <div className="mb-4">
          <h1 className="text-lg font-bold tracking-tight">Prospect Report</h1>
          <p className="text-xs text-muted-foreground">Detailed analytics for your prospect pipeline.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-lg" />)}
        </div>
      </MainLayout>
    );
  }

  const totalProspects = data?.totalProspects || 0;
  const converted = data?.converted || 0;
  const conversionRate = data?.conversionRate || 0;
  const hotCount = data?.hotCount || 0;

  // Status pie data
  const statusData = data ? Object.entries(data.statusCounts).map(([status, count]) => ({
    name: STATUS_LABELS[status] || status.replace(/_/g, ' '),
    value: count,
  })) : [];

  // Source bar data
  const sourceData = data ? Object.entries(data.sourceCounts).map(([source, count]) => ({
    name: source.replace(/_/g, ' '),
    count,
  })) : [];

  // Score data
  const scoreData = [
    { name: 'Hot (≥70)', value: data?.hotCount || 0, fill: 'hsl(var(--destructive))' },
    { name: 'Warm (40-69)', value: data?.warmCount || 0, fill: 'hsl(var(--warning))' },
    { name: 'Cold (<40)', value: data?.coldCount || 0, fill: 'hsl(var(--primary))' },
    { name: 'Unscored', value: data?.unscored || 0, fill: 'hsl(var(--muted-foreground))' },
  ].filter(d => d.value > 0);

  // Funnel data
  const funnelData = [
    { name: 'Total Created', value: data?.totalCreated || 0, fill: 'hsl(var(--muted-foreground))' },
    { name: 'Contacted', value: data?.contacted || 0, fill: 'hsl(var(--primary))' },
    { name: 'Interested', value: data?.interested || 0, fill: 'hsl(var(--warning))' },
    { name: 'Meeting Set', value: data?.meetingScheduled || 0, fill: 'hsl(var(--success))' },
    { name: 'Proposal Sent', value: data?.proposalSent || 0, fill: 'hsl(220, 70%, 55%)' },
    { name: 'Converted', value: data?.converted || 0, fill: 'hsl(var(--success))' },
  ];

  return (
    <MainLayout>
      <div className="mb-4">
        <h1 className="text-lg font-bold tracking-tight">Prospect Report</h1>
        <p className="text-xs text-muted-foreground">Detailed analytics for your prospect pipeline.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KPICard icon={Users} label="Total Prospects" value={totalProspects} color="primary" />
        <KPICard icon={Flame} label="Hot Prospects" value={hotCount} color="destructive" />
        <KPICard icon={TrendingUp} label="Converted" value={converted} color="success" />
        <KPICard icon={GitBranch} label="Conversion Rate" value={`${conversionRate}%`} color="warning" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Status Distribution */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-1">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UserSearch className="h-4 w-4 text-muted-foreground" />
              Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {statusData.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={220}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" cx="50%" cy="50%" outerRadius={80} strokeWidth={2}>
                      {statusData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 flex-1">
                  {statusData.map((d, idx) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                        <span className="truncate">{d.name}</span>
                      </div>
                      <span className="font-bold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Score Breakdown */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-1">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Flame className="h-4 w-4 text-muted-foreground" />
              Score Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {scoreData.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={220}>
                  <PieChart>
                    <Pie data={scoreData} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={80} strokeWidth={2}>
                      {scoreData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 flex-1">
                  {scoreData.map(d => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.fill }} />
                        <span>{d.name}</span>
                      </div>
                      <span className="font-bold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Source Distribution */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-1">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Globe className="h-4 w-4 text-muted-foreground" />
              Prospects by Source
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {sourceData.length === 0 ? (
              <EmptyState />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={sourceData} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Conversion Funnel */}
        <Card className="border-border/60">
          <CardHeader className="py-3 px-4 pb-1">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-muted-foreground" />
              Conversion Funnel
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {totalProspects === 0 ? (
              <EmptyState />
            ) : (
              <div className="space-y-2">
                {funnelData.map((stage, idx) => {
                  const widthPct = totalProspects > 0 ? Math.max((stage.value / totalProspects) * 100, 5) : 0;
                  const dropoff = idx > 0 && funnelData[idx - 1].value > 0
                    ? Math.round(((funnelData[idx - 1].value - stage.value) / funnelData[idx - 1].value) * 100)
                    : 0;
                  return (
                    <div key={stage.name}>
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs">{stage.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">{stage.value}</span>
                          {idx > 0 && dropoff > 0 && (
                            <Badge variant="outline" className="text-[9px] h-4 px-1 text-destructive border-destructive/30">
                              -{dropoff}%
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="h-5 rounded bg-muted/20 overflow-hidden">
                        <div className="h-full rounded transition-all" style={{ width: `${widthPct}%`, backgroundColor: stage.fill }} />
                      </div>
                    </div>
                  );
                })}
                <div className="text-center pt-2 border-t border-border/50">
                  <span className="text-sm font-bold">{conversionRate}%</span>
                  <span className="text-xs text-muted-foreground ml-1">overall conversion rate</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        {/* Tag Distribution */}
        <ProspectTagWidget />
      </div>
    </MainLayout>
  );
};

function KPICard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <Card className={cn('border-border/60')}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', `bg-${color}/10`)}>
          <Icon className={cn('h-5 w-5', `text-${color}`)} />
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <UserSearch className="h-8 w-8 text-muted-foreground/30 mb-2" />
      <p className="text-xs text-muted-foreground">No data available</p>
    </div>
  );
}

export default ProspectReport;
