import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTargetManagement, TARGET_TYPE_LABELS } from '@/hooks/useTargetManagement';
import { useAuth } from '@/contexts/AuthContext';
import { LEAD_SOURCE_LABELS } from '@/types/crm';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import {
  Target, TrendingUp, Users, Megaphone, BarChart3, ArrowUpRight,
  ArrowDownRight, Loader2, Zap,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2, 220 70% 50%))',
  'hsl(var(--chart-3, 280 65% 60%))',
  'hsl(var(--chart-4, 30 80% 55%))',
  'hsl(var(--chart-5, 160 60% 45%))',
  'hsl(var(--accent))',
];

const DigitalMarketingDashboard: React.FC = () => {
  const { user } = useAuth();
  const currentMonth = format(new Date(), 'yyyy-MM-01');
  const { targets } = useTargetManagement(currentMonth);

  const monthStart = startOfMonth(new Date()).toISOString();
  const monthEnd = endOfMonth(new Date()).toISOString();

  // Fetch leads for the current month
  const { data: monthLeads = [], isLoading } = useQuery({
    queryKey: ['marketing-leads', monthStart, monthEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('id, lead_source, call_status, created_at, is_converted, converted_at')
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd)
        .eq('is_archived', false);
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch last 6 months trend
  const { data: trendData = [] } = useQuery({
    queryKey: ['marketing-trend'],
    queryFn: async () => {
      const sixMonthsAgo = subMonths(new Date(), 5);
      const { data, error } = await supabase
        .from('leads')
        .select('id, lead_source, call_status, created_at, is_converted')
        .gte('created_at', startOfMonth(sixMonthsAgo).toISOString())
        .eq('is_archived', false);
      if (error) throw error;
      return data || [];
    },
  });

  // Marketing targets (lead_generation, mql, conversion_rate, campaign_leads, cost_per_lead)
  const marketingTargets = useMemo(() => 
    targets.filter(t => ['lead_generation', 'mql', 'conversion_rate', 'campaign_leads', 'cost_per_lead'].includes(t.target_type)),
    [targets]
  );

  // Source breakdown
  const sourceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    monthLeads.forEach((l: any) => {
      const src = l.lead_source || 'unknown';
      counts[src] = (counts[src] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([source, count]) => ({
        source,
        label: (LEAD_SOURCE_LABELS as any)[source] || source,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [monthLeads]);

  // Status breakdown
  const statusBreakdown = useMemo(() => {
    const qualified = monthLeads.filter((l: any) => 
      ['interested', 'qualified', 'proposal_sent', 'negotiation', 'won', 'requirement_discussion'].includes(l.call_status)
    ).length;
    const converted = monthLeads.filter((l: any) => l.is_converted).length;
    const total = monthLeads.length;
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : '0';
    const qualificationRate = total > 0 ? ((qualified / total) * 100).toFixed(1) : '0';

    return { total, qualified, converted, conversionRate, qualificationRate };
  }, [monthLeads]);

  // Monthly trend for chart
  const monthlyTrend = useMemo(() => {
    const months: Record<string, { total: number; converted: number; qualified: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const key = format(d, 'yyyy-MM');
      months[key] = { total: 0, converted: 0, qualified: 0 };
    }
    trendData.forEach((l: any) => {
      const key = format(new Date(l.created_at), 'yyyy-MM');
      if (months[key]) {
        months[key].total++;
        if (l.is_converted) months[key].converted++;
        if (['interested', 'qualified', 'proposal_sent', 'negotiation', 'won', 'requirement_discussion'].includes(l.call_status)) {
          months[key].qualified++;
        }
      }
    });
    return Object.entries(months).map(([month, data]) => ({
      month: format(new Date(month + '-01'), 'MMM yy'),
      ...data,
    }));
  }, [trendData]);

  // Pie chart data for sources
  const pieData = sourceBreakdown.map((s, i) => ({
    name: s.label,
    value: s.count,
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-border">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-foreground flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-muted-foreground" />
              Digital Marketing Dashboard
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Lead generation performance & campaign analytics</p>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: 'Leads Generated', value: statusBreakdown.total, icon: Users, sub: '' },
            { label: 'Qualified (MQL)', value: statusBreakdown.qualified, icon: Zap, sub: `${statusBreakdown.qualificationRate}% qualification rate` },
            { label: 'Converted to Deal', value: statusBreakdown.converted, icon: ArrowUpRight, sub: `${statusBreakdown.conversionRate}% conversion rate` },
            { label: 'Top Source', value: sourceBreakdown[0]?.label || '—', icon: BarChart3, sub: `${sourceBreakdown[0]?.count || 0} leads`, isText: true },
            { label: 'Active Sources', value: sourceBreakdown.length, icon: TrendingUp, sub: '' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-md border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{k.label}</p>
                    <p className={`mt-1 font-semibold text-foreground tabular-nums tracking-tight ${k.isText ? 'text-base truncate' : 'text-[22px]'}`}>{k.value}</p>
                    {k.sub && <p className="text-[11px] text-muted-foreground mt-1">{k.sub}</p>}
                  </div>
                  <div className="h-8 w-8 rounded-md bg-muted border border-border flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>


        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="sources">Source Performance</TabsTrigger>
            <TabsTrigger value="targets">Targets</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Monthly Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Lead Generation Trend (6 Months)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="month" className="text-xs fill-muted-foreground" />
                        <YAxis className="text-xs fill-muted-foreground" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))', 
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px',
                            color: 'hsl(var(--foreground))'
                          }} 
                        />
                        <Legend />
                        <Line type="monotone" dataKey="total" name="Total Leads" stroke="hsl(var(--primary))" strokeWidth={2} />
                        <Line type="monotone" dataKey="qualified" name="Qualified" stroke="hsl(var(--chart-2, 220 70% 50%))" strokeWidth={2} />
                        <Line type="monotone" dataKey="converted" name="Converted" stroke="hsl(var(--chart-3, 160 60% 45%))" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Source Distribution Pie */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Lead Source Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          dataKey="value"
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        >
                          {pieData.map((entry, i) => (
                            <Cell key={i} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Source Performance Tab */}
          <TabsContent value="sources" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Channel Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sourceBreakdown} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis type="number" className="text-xs fill-muted-foreground" />
                      <YAxis dataKey="label" type="category" width={120} className="text-xs fill-muted-foreground" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }} 
                      />
                      <Bar dataKey="count" name="Leads" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Source Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sourceBreakdown.map((source, i) => {
                const pct = statusBreakdown.total > 0 ? ((source.count / statusBreakdown.total) * 100).toFixed(1) : '0';
                return (
                  <Card key={source.source}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-sm text-foreground">{source.label}</h3>
                        <Badge variant="secondary" className="text-xs">{source.count} leads</Badge>
                      </div>
                      <Progress value={parseFloat(pct)} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">{pct}% of total</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Targets Tab */}
          <TabsContent value="targets" className="space-y-4">
            {marketingTargets.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Target className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-medium text-foreground">No Marketing Targets Set</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Set lead generation, MQL, or conversion rate targets from the Targets management page.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {marketingTargets.map(target => {
                  let achieved = 0;
                  if (target.target_type === 'lead_generation' || target.target_type === 'campaign_leads') {
                    achieved = statusBreakdown.total;
                  } else if (target.target_type === 'mql') {
                    achieved = statusBreakdown.qualified;
                  } else if (target.target_type === 'conversion_rate') {
                    achieved = parseFloat(statusBreakdown.conversionRate);
                  }
                  const progress = target.target_value > 0 ? Math.min((achieved / target.target_value) * 100, 100) : 0;
                  const isAchieved = achieved >= target.target_value;

                  return (
                    <Card key={target.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-medium text-sm text-foreground">
                            {TARGET_TYPE_LABELS[target.target_type as keyof typeof TARGET_TYPE_LABELS] || target.target_type}
                          </h3>
                          {isAchieved ? (
                            <Badge className="bg-green-500/10 text-green-700 border-green-200 text-xs">
                              <ArrowUpRight className="w-3 h-3 mr-1" /> Achieved
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              <ArrowDownRight className="w-3 h-3 mr-1" /> In Progress
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-end gap-1 mb-2">
                          <span className="text-2xl font-bold text-foreground">{achieved}</span>
                          <span className="text-sm text-muted-foreground mb-0.5">/ {target.target_value}</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">
                          {target.user_name || 'Team'} • {progress.toFixed(0)}% complete
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default DigitalMarketingDashboard;
