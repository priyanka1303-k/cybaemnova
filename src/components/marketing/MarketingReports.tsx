import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMarketingLeads, LEAD_SOURCE_OPTIONS } from '@/hooks/useMarketingLeads';
import { useMarketingCampaigns, CAMPAIGN_CHANNELS } from '@/hooks/useMarketingCampaigns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/formatters';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Filter, Loader2 } from 'lucide-react';
import { format, subMonths, startOfMonth } from 'date-fns';

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2, 220 70% 50%))',
  'hsl(var(--chart-3, 280 65% 60%))',
  'hsl(var(--chart-4, 30 80% 55%))',
  'hsl(var(--chart-5, 160 60% 45%))',
  'hsl(var(--accent))',
];

const MarketingReports: React.FC = () => {
  const { leads, stats } = useMarketingLeads();
  const { campaigns } = useMarketingCampaigns();
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRange, setDateRange] = useState('all');

  // Revenue from converted leads (via sales closures)
  const { data: revenueData = [] } = useQuery({
    queryKey: ['marketing-revenue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('closures')
        .select('amount, created_at, lead_id')
        .eq('is_archived', false);
      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60_000,
  });

  // Campaign performance data
  const campaignPerf = useMemo(() => {
    return campaigns
      .filter(c => channelFilter === 'all' || c.channel === channelFilter)
      .map(c => ({
        name: c.campaign_name.length > 18 ? c.campaign_name.slice(0, 18) + '…' : c.campaign_name,
        leads: c.leads_generated,
        deals: c.deals_converted,
        budget: Number(c.budget),
        spent: Number(c.spent),
        cpl: c.leads_generated > 0 ? Number(c.spent) / c.leads_generated : 0,
        roi: Number(c.budget) > 0 ? ((Number(c.spent) / Number(c.budget)) * 100).toFixed(0) : 0,
      }))
      .sort((a, b) => b.leads - a.leads)
      .slice(0, 10);
  }, [campaigns, channelFilter]);

  // Source breakdown
  const sourceData = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => {
      const src = l.lead_source || 'other';
      counts[src] = (counts[src] || 0) + 1;
    });
    return Object.entries(counts).map(([source, count], i) => ({
      name: LEAD_SOURCE_OPTIONS.find(s => s.value === source)?.label || source,
      value: count,
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }));
  }, [leads]);

  // Conversion funnel
  const funnelData = useMemo(() => [
    { stage: 'Total Leads', count: stats.total },
    { stage: 'Engaged', count: stats.engaged + stats.mql + stats.sql + stats.converted },
    { stage: 'MQL', count: stats.mql + stats.sql + stats.converted },
    { stage: 'SQL', count: stats.sql + stats.converted },
    { stage: 'Converted', count: stats.converted },
  ], [stats]);

  const totalRevenue = revenueData.reduce((s, c) => s + (Number((c as any).amount) || 0), 0);
  const totalSpent = campaigns.reduce((s, c) => s + Number(c.spent), 0);
  const overallCPL = stats.total > 0 ? totalSpent / stats.total : 0;
  const overallROI = totalSpent > 0 ? ((totalRevenue - totalSpent) / totalSpent * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Leads</p><p className="text-2xl font-bold">{stats.total}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Conversion Rate</p><p className="text-2xl font-bold">{stats.total > 0 ? ((stats.converted / stats.total) * 100).toFixed(1) : 0}%</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Cost per Lead</p><p className="text-2xl font-bold">{formatCurrency(overallCPL)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Revenue Impact</p><p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">ROI</p><p className={`text-2xl font-bold ${overallROI >= 0 ? 'text-green-600' : 'text-destructive'}`}>{overallROI.toFixed(0)}%</p></CardContent></Card>
      </div>

      {/* Filter */}
      <div className="flex gap-3 items-center">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={channelFilter} onValueChange={setChannelFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Channel" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Channels</SelectItem>
            {CAMPAIGN_CHANNELS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Campaign Performance */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Campaign Performance</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaignPerf}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs fill-muted-foreground" angle={-15} textAnchor="end" height={60} />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} />
                  <Legend />
                  <Bar dataKey="leads" name="Leads" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="deals" name="Deals" fill="hsl(var(--chart-5, 160 60% 45%))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Source Distribution */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Lead Source Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sourceData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                    {sourceData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Conversion Funnel</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis type="number" className="text-xs fill-muted-foreground" />
                <YAxis dataKey="stage" type="category" className="text-xs fill-muted-foreground" width={100} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Details Table */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Campaign Detail Report</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Deals</TableHead>
                <TableHead className="text-right">CPL</TableHead>
                <TableHead className="text-right">Conv. Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns
                .filter(c => channelFilter === 'all' || c.channel === channelFilter)
                .map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.campaign_name}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs capitalize">{c.channel.replace('_', ' ')}</Badge></TableCell>
                  <TableCell className="text-right">{formatCurrency(Number(c.budget))}</TableCell>
                  <TableCell className="text-right">{formatCurrency(Number(c.spent))}</TableCell>
                  <TableCell className="text-right">{c.leads_generated}</TableCell>
                  <TableCell className="text-right">{c.deals_converted}</TableCell>
                  <TableCell className="text-right">{formatCurrency(Number(c.cost_per_lead))}</TableCell>
                  <TableCell className="text-right">{Number(c.conversion_rate).toFixed(1)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default MarketingReports;
