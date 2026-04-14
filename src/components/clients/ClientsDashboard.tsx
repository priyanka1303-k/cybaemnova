import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { isManagerRole, isFinanceRole } from '@/types/crm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Building2, Users, TrendingUp, DollarSign, Star, Activity,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
  startOfMonth, endOfDay, startOfYear, subMonths, endOfMonth,
  startOfQuarter, endOfQuarter, subQuarters, format,
} from 'date-fns';
import { formatCurrency } from '@/lib/formatters';

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(142, 71%, 45%)',
  'hsl(25, 95%, 53%)',
  'hsl(0, 84%, 60%)',
  'hsl(217, 91%, 60%)',
  'hsl(270, 70%, 60%)',
];

type DateFilter = 'this_month' | 'last_month' | 'this_quarter' | 'this_year' | 'all';

const DATE_LABELS: Record<DateFilter, string> = {
  this_month: 'This Month',
  last_month: 'Last Month',
  this_quarter: 'This Quarter',
  this_year: 'This Year',
  all: 'All Time',
};

function getDateRange(filter: DateFilter) {
  const now = new Date();
  switch (filter) {
    case 'this_month': return { from: startOfMonth(now), to: endOfDay(now) };
    case 'last_month': { const prev = subMonths(now, 1); return { from: startOfMonth(prev), to: endOfMonth(prev) }; }
    case 'this_quarter': return { from: startOfQuarter(now), to: endOfDay(now) };
    case 'this_year': return { from: startOfYear(now), to: endOfDay(now) };
    case 'all': return { from: new Date('2020-01-01'), to: endOfDay(now) };
  }
}

const ClientsDashboard: React.FC = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const [dateFilter, setDateFilter] = useState<DateFilter>('this_year');
  const canSeeFinance = isFinanceRole(role);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients-dashboard', tenantId, dateFilter],
    enabled: !!tenantId && !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      const range = getDateRange(dateFilter);
      const { data, error } = await supabase
        .from('clients')
        .select('id, business_name, status, total_revenue_collected, total_deals_count, average_deal_size, clv_actual, clv_trend, client_age_months, created_at, primary_sales_executive_id, company_size')
        .eq('tenant_id', tenantId!)
        .gte('created_at', range.from.toISOString())
        .lte('created_at', range.to.toISOString())
        .order('total_revenue_collected', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Also get all clients for all-time stats (top clients)
  const { data: allClients = [] } = useQuery({
    queryKey: ['clients-all-dashboard', tenantId],
    enabled: !!tenantId && !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, business_name, status, total_revenue_collected, total_deals_count, clv_actual, clv_trend, created_at, primary_sales_executive_id')
        .eq('tenant_id', tenantId!)
        .order('total_revenue_collected', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-minimal-dashboard'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name');
      return data || [];
    },
  });
  const profileMap = useMemo(() => {
    const m: Record<string, string> = {};
    profiles.forEach((p: any) => { m[p.id] = p.full_name || '—'; });
    return m;
  }, [profiles]);

  const stats = useMemo(() => {
    const total = clients.length;
    const active = clients.filter((c: any) => c.status === 'active').length;
    const recentClients = clients.filter((c: any) => {
      const created = new Date(c.created_at);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return created >= thirtyDaysAgo;
    }).length;
    const highValue = clients.filter((c: any) => c.total_revenue_collected > 100000).length;
    const totalRevenue = clients.reduce((sum: number, c: any) => sum + (c.total_revenue_collected || 0), 0);
    const avgDealSize = clients.length > 0
      ? clients.reduce((sum: number, c: any) => sum + (c.average_deal_size || 0), 0) / clients.length
      : 0;
    return { total, active, recentClients, highValue, totalRevenue, avgDealSize };
  }, [clients]);

  // Status distribution
  const statusDist = useMemo(() => {
    const counts: Record<string, number> = {};
    allClients.forEach((c: any) => {
      const label = (c.status || 'active').charAt(0).toUpperCase() + (c.status || 'active').slice(1);
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [allClients]);

  // Top clients by revenue
  const topClients = useMemo(() => {
    return allClients
      .filter((c: any) => c.total_revenue_collected > 0)
      .slice(0, 10)
      .map((c: any) => ({
        name: c.business_name?.substring(0, 20) || 'Unknown',
        revenue: c.total_revenue_collected || 0,
        deals: c.total_deals_count || 0,
        trend: c.clv_trend,
      }));
  }, [allClients]);

  // CLV trend distribution
  const clvTrendDist = useMemo(() => {
    const counts = { Up: 0, Stable: 0, Down: 0 };
    allClients.forEach((c: any) => {
      if (c.clv_trend === 'up') counts.Up++;
      else if (c.clv_trend === 'down') counts.Down++;
      else counts.Stable++;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).filter(v => v.value > 0);
  }, [allClients]);

  const cards = [
    { title: 'Total Clients', value: stats.total, icon: Building2, color: 'text-primary' },
    { title: 'Active Clients', value: stats.active, icon: Users, color: 'text-green-600' },
    { title: 'New (30d)', value: stats.recentClients, icon: Activity, color: 'text-blue-500' },
    { title: 'High Value', value: stats.highValue, icon: Star, color: 'text-amber-500' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as DateFilter)}>
          <SelectTrigger className="w-[160px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(DATE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="outline" className="text-xs">
          {format(getDateRange(dateFilter).from, 'dd MMM')} – {format(getDateRange(dateFilter).to, 'dd MMM yyyy')}
        </Badge>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-1">
                <c.icon className={`h-4 w-4 ${c.color}`} />
                <span className="text-xl font-bold">{c.value}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">{c.title}</p>
            </CardContent>
          </Card>
        ))}
        {canSeeFinance && (
          <>
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <span className="text-lg font-bold">{formatCurrency(stats.totalRevenue)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">Total Revenue</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                  <span className="text-lg font-bold">{formatCurrency(stats.avgDealSize)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">Avg Deal Size</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Client Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Client Status</CardTitle>
          </CardHeader>
          <CardContent>
            {statusDist.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {statusDist.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            )}
          </CardContent>
        </Card>

        {/* Top Clients */}
        {canSeeFinance && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Top Clients by Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              {topClients.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={topClients} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={90} />
                    <RechartsTooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="Revenue" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No revenue data</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* CLV Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">CLV Trend Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {clvTrendDist.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={clvTrendDist}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <RechartsTooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Clients">
                    {clvTrendDist.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.name === 'Up' ? 'hsl(142, 71%, 45%)' : entry.name === 'Down' ? 'hsl(0, 84%, 60%)' : 'hsl(var(--primary))'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Clients Table */}
      {topClients.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Star className="h-4 w-4" />
              Top Clients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Client</th>
                    {canSeeFinance && <th className="text-center py-2 px-2 font-medium text-muted-foreground">Revenue</th>}
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Deals</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {topClients.map((c) => (
                    <tr key={c.name} className="border-b border-muted/50">
                      <td className="py-2 px-2 font-medium">{c.name}</td>
                      {canSeeFinance && <td className="py-2 px-2 text-center">{formatCurrency(c.revenue)}</td>}
                      <td className="py-2 px-2 text-center">{c.deals}</td>
                      <td className="py-2 px-2 text-center">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${c.trend === 'up' ? 'bg-green-100 text-green-700' : c.trend === 'down' ? 'bg-red-100 text-red-700' : ''}`}
                        >
                          {c.trend === 'up' ? '↑ Up' : c.trend === 'down' ? '↓ Down' : '→ Stable'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ClientsDashboard;
