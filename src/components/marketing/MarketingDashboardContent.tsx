import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  ArrowDownRight, Loader2, Zap, IndianRupee, FolderKanban,
  Calendar, Eye, Pause, ChevronRight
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

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
  color: 'hsl(var(--foreground))',
};

const MarketingDashboardContent: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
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
        .select('id, lead_source, call_status, created_at, is_converted, converted_at, company_name')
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

  const campaignStats = useMemo(() => {
    const active = campaigns.filter(c => c.status === 'active').length;
    const totalBudget = campaigns.reduce((s, c) => s + Number(c.budget), 0);
    const totalSpent = campaigns.reduce((s, c) => s + Number(c.spent), 0);
    const totalLeads = campaigns.reduce((s, c) => s + c.leads_generated, 0);
    return { active, totalBudget, totalSpent, totalLeads };
  }, [campaigns]);

  const budgetUtilization = campaignStats.totalBudget > 0
    ? ((campaignStats.totalSpent / campaignStats.totalBudget) * 100).toFixed(0)
    : '0';

  const pieData = sourceBreakdown.map((s, i) => ({
    name: s.label, value: s.count, fill: CHART_COLORS[i % CHART_COLORS.length]
  }));

  const recentLeads = monthLeads.slice(0, 5);
  const activeCampaigns = campaigns.filter(c => c.status === 'active').slice(0, 5);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── SECTION 1: KPI Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Leads Generated',
            value: statusBreakdown.total,
            icon: Users,
            color: 'text-primary',
            bgColor: 'bg-primary/10',
          },
          {
            label: 'Qualified (MQL)',
            value: statusBreakdown.qualified,
            sub: `${statusBreakdown.qualificationRate}% rate`,
            icon: Zap,
            color: 'text-amber-600',
            bgColor: 'bg-amber-500/10',
          },
          {
            label: 'Converted',
            value: statusBreakdown.converted,
            sub: `${statusBreakdown.conversionRate}% rate`,
            icon: ArrowUpRight,
            color: 'text-green-600',
            bgColor: 'bg-green-500/10',
          },
          {
            label: 'Active Campaigns',
            value: campaignStats.active,
            icon: FolderKanban,
            color: 'text-violet-600',
            bgColor: 'bg-violet-500/10',
          },
          {
            label: 'Budget vs Spent',
            value: `${budgetUtilization}%`,
            sub: `₹${campaignStats.totalSpent.toLocaleString()} / ₹${campaignStats.totalBudget.toLocaleString()}`,
            icon: IndianRupee,
            color: 'text-blue-600',
            bgColor: 'bg-blue-500/10',
          },
        ].map((kpi) => (
          <Card key={kpi.label} className="border border-border/50">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground tracking-tight">{kpi.value}</p>
              <p className="text-xs text-muted-foreground font-medium mt-1">{kpi.label}</p>
              {kpi.sub && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{kpi.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── SECTION 2: Charts (2-column) ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Lead Generation Trend</CardTitle>
            <p className="text-xs text-muted-foreground">Last 6 months overview</p>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-xs fill-muted-foreground" />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line type="monotone" dataKey="total" name="Total" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="qualified" name="Qualified" stroke="hsl(var(--chart-2, 220 70% 50%))" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="converted" name="Converted" stroke="hsl(var(--chart-3, 160 60% 45%))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Lead Source Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">Current month breakdown</p>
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
                    innerRadius={50}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── SECTION 3: Action Panels ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Leads */}
        <Card className="border border-border/50">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">Recent Leads</CardTitle>
              <p className="text-xs text-muted-foreground">Latest leads this month</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/marketing/leads')} className="text-xs gap-1">
              View All <ChevronRight className="w-3 h-3" />
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {recentLeads.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No leads this month yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentLeads.map((lead: any) => (
                  <div key={lead.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {lead.company_name || 'Unknown'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(LEAD_SOURCE_LABELS as any)[lead.lead_source] || lead.lead_source}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0 ml-2">
                      {lead.call_status?.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Campaigns */}
        <Card className="border border-border/50">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">Active Campaigns</CardTitle>
              <p className="text-xs text-muted-foreground">Currently running campaigns</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/marketing/campaigns')} className="text-xs gap-1">
              View All <ChevronRight className="w-3 h-3" />
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {activeCampaigns.length === 0 ? (
              <div className="text-center py-8">
                <FolderKanban className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No active campaigns</p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeCampaigns.map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{campaign.campaign_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {campaign.leads_generated} leads · ₹{Number(campaign.spent).toLocaleString()} spent
                      </p>
                    </div>
                    <Badge className="bg-green-500/15 text-green-700 dark:text-green-300 text-xs shrink-0 ml-2">
                      Active
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Campaign Performance Comparison ──────────────────────────── */}
      {campaigns.length > 0 && (
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Campaign Performance</CardTitle>
            <p className="text-xs text-muted-foreground">Leads & deals by campaign</p>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaigns.slice(0, 10).map(c => ({
                  name: c.campaign_name.length > 15 ? c.campaign_name.slice(0, 15) + '…' : c.campaign_name,
                  leads: c.leads_generated,
                  deals: c.deals_converted,
                  spent: Number(c.spent),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs fill-muted-foreground" angle={-20} textAnchor="end" height={60} />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="leads" name="Leads" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="deals" name="Deals" fill="hsl(var(--chart-3, 160 60% 45%))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Targets ──────────────────────────────────────────────────── */}
      {marketingTargets.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Marketing Targets</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {marketingTargets.map(target => {
              let achieved = 0;
              if (target.target_type === 'lead_generation' || target.target_type === 'campaign_leads') achieved = statusBreakdown.total;
              else if (target.target_type === 'mql') achieved = statusBreakdown.qualified;
              else if (target.target_type === 'conversion_rate') achieved = parseFloat(statusBreakdown.conversionRate);
              const progress = target.target_value > 0 ? Math.min((achieved / target.target_value) * 100, 100) : 0;
              return (
                <Card key={target.id} className="border border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-sm">{TARGET_TYPE_LABELS[target.target_type as keyof typeof TARGET_TYPE_LABELS] || target.target_type}</h3>
                      {achieved >= target.target_value ? (
                        <Badge className="bg-green-500/10 text-green-700 text-xs gap-1"><ArrowUpRight className="w-3 h-3" /> Achieved</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs gap-1"><ArrowDownRight className="w-3 h-3" /> In Progress</Badge>
                      )}
                    </div>
                    <p className="text-2xl font-bold">{achieved} <span className="text-sm font-normal text-muted-foreground">/ {target.target_value}</span></p>
                    <Progress value={progress} className="h-2 mt-2" />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketingDashboardContent;
