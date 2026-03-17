import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useMarketingCampaigns } from '@/hooks/useMarketingCampaigns';
import { useTargetManagement, TARGET_TYPE_LABELS } from '@/hooks/useTargetManagement';
import { useAuth } from '@/contexts/AuthContext';
import { LEAD_SOURCE_LABELS } from '@/types/crm';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import {
  Target, TrendingUp, Users, BarChart3, ArrowUpRight,
  ArrowDownRight, Loader2, Zap, IndianRupee,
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

const MarketingDashboardContent: React.FC = () => {
  const { user } = useAuth();
  const { campaigns } = useMarketingCampaigns();
  const currentMonth = format(new Date(), 'yyyy-MM-01');
  const { targets } = useTargetManagement(currentMonth);

  const monthStart = startOfMonth(new Date()).toISOString();
  const monthEnd = endOfMonth(new Date()).toISOString();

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

  const marketingTargets = useMemo(() =>
    targets.filter(t => ['lead_generation', 'mql', 'conversion_rate', 'campaign_leads', 'cost_per_lead'].includes(t.target_type)),
    [targets]
  );

  const sourceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    monthLeads.forEach((l: any) => {
      const src = l.lead_source || 'unknown';
      counts[src] = (counts[src] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([source, count]) => ({ source, label: (LEAD_SOURCE_LABELS as any)[source] || source, count }))
      .sort((a, b) => b.count - a.count);
  }, [monthLeads]);

  const statusBreakdown = useMemo(() => {
    const qualified = monthLeads.filter((l: any) =>
      ['interested', 'qualified', 'proposal_sent', 'negotiation', 'won', 'requirement_discussion'].includes(l.call_status)
    ).length;
    const converted = monthLeads.filter((l: any) => l.is_converted).length;
    const total = monthLeads.length;
    return {
      total, qualified, converted,
      conversionRate: total > 0 ? ((converted / total) * 100).toFixed(1) : '0',
      qualificationRate: total > 0 ? ((qualified / total) * 100).toFixed(1) : '0',
    };
  }, [monthLeads]);

  const monthlyTrend = useMemo(() => {
    const months: Record<string, { total: number; converted: number; qualified: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      months[format(d, 'yyyy-MM')] = { total: 0, converted: 0, qualified: 0 };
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
    return Object.entries(months).map(([month, data]) => ({ month: format(new Date(month + '-01'), 'MMM yy'), ...data }));
  }, [trendData]);

  // Campaign performance summary
  const campaignStats = useMemo(() => {
    const active = campaigns.filter(c => c.status === 'active').length;
    const totalBudget = campaigns.reduce((s, c) => s + Number(c.budget), 0);
    const totalSpent = campaigns.reduce((s, c) => s + Number(c.spent), 0);
    const totalLeads = campaigns.reduce((s, c) => s + c.leads_generated, 0);
    return { active, totalBudget, totalSpent, totalLeads };
  }, [campaigns]);

  const pieData = sourceBreakdown.map((s, i) => ({ name: s.label, value: s.count, fill: CHART_COLORS[i % CHART_COLORS.length] }));

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Leads Generated</p>
            <p className="text-2xl font-bold text-foreground">{statusBreakdown.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Qualified (MQL)</p>
            <p className="text-2xl font-bold text-foreground">{statusBreakdown.qualified}</p>
            <p className="text-xs text-muted-foreground">{statusBreakdown.qualificationRate}% rate</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Converted</p>
            <p className="text-2xl font-bold text-foreground">{statusBreakdown.converted}</p>
            <p className="text-xs text-muted-foreground">{statusBreakdown.conversionRate}% rate</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Active Campaigns</p>
            <p className="text-2xl font-bold text-foreground">{campaignStats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Budget</p>
            <p className="text-2xl font-bold text-foreground">₹{campaignStats.totalBudget.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Spent</p>
            <p className="text-2xl font-bold text-foreground">₹{campaignStats.totalSpent.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Lead Generation Trend (6 Months)</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-xs fill-muted-foreground" />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} />
                  <Legend />
                  <Line type="monotone" dataKey="total" name="Total" stroke="hsl(var(--primary))" strokeWidth={2} />
                  <Line type="monotone" dataKey="qualified" name="Qualified" stroke="hsl(var(--chart-2, 220 70% 50%))" strokeWidth={2} />
                  <Line type="monotone" dataKey="converted" name="Converted" stroke="hsl(var(--chart-3, 160 60% 45%))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Lead Source Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Performance Comparison */}
      {campaigns.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Campaign Performance</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaigns.slice(0, 10).map(c => ({ name: c.campaign_name.length > 15 ? c.campaign_name.slice(0, 15) + '…' : c.campaign_name, leads: c.leads_generated, deals: c.deals_converted, spent: Number(c.spent) }))}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs fill-muted-foreground" angle={-20} textAnchor="end" height={60} />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} />
                  <Legend />
                  <Bar dataKey="leads" name="Leads" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="deals" name="Deals" fill="hsl(var(--chart-3, 160 60% 45%))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Targets */}
      {marketingTargets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {marketingTargets.map(target => {
            let achieved = 0;
            if (target.target_type === 'lead_generation' || target.target_type === 'campaign_leads') achieved = statusBreakdown.total;
            else if (target.target_type === 'mql') achieved = statusBreakdown.qualified;
            else if (target.target_type === 'conversion_rate') achieved = parseFloat(statusBreakdown.conversionRate);
            const progress = target.target_value > 0 ? Math.min((achieved / target.target_value) * 100, 100) : 0;
            return (
              <Card key={target.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-sm">{TARGET_TYPE_LABELS[target.target_type as keyof typeof TARGET_TYPE_LABELS] || target.target_type}</h3>
                    {achieved >= target.target_value ? (
                      <Badge className="bg-green-500/10 text-green-700 text-xs"><ArrowUpRight className="w-3 h-3 mr-1" /> Achieved</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs"><ArrowDownRight className="w-3 h-3 mr-1" /> In Progress</Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold">{achieved} <span className="text-sm font-normal text-muted-foreground">/ {target.target_value}</span></p>
                  <Progress value={progress} className="h-2 mt-2" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarketingDashboardContent;
