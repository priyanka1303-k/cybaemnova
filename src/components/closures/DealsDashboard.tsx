import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { isManagerRole, isFinanceRole, PAYMENT_STATUS_LABELS } from '@/types/crm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Briefcase, CheckCircle, XCircle, DollarSign,
  TrendingUp, BarChart3, ArrowRightCircle,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
} from 'recharts';
import {
  startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths,
  startOfQuarter, endOfQuarter, subQuarters, startOfYear,
  format, eachMonthOfInterval, eachDayOfInterval, isSameMonth, isSameDay,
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

type DateFilter = 'this_month' | 'last_month' | 'this_quarter' | 'last_quarter' | 'this_year' | 'all';

const DATE_LABELS: Record<DateFilter, string> = {
  this_month: 'This Month',
  last_month: 'Last Month',
  this_quarter: 'This Quarter',
  last_quarter: 'Last Quarter',
  this_year: 'This Year',
  all: 'All Time',
};

function getDateRange(filter: DateFilter) {
  const now = new Date();
  switch (filter) {
    case 'this_month': return { from: startOfMonth(now), to: endOfDay(now) };
    case 'last_month': { const prev = subMonths(now, 1); return { from: startOfMonth(prev), to: endOfMonth(prev) }; }
    case 'this_quarter': return { from: startOfQuarter(now), to: endOfDay(now) };
    case 'last_quarter': { const prev = subQuarters(now, 1); return { from: startOfQuarter(prev), to: endOfQuarter(prev) }; }
    case 'this_year': return { from: startOfYear(now), to: endOfDay(now) };
    case 'all': return { from: new Date('2020-01-01'), to: endOfDay(now) };
  }
}

const DealsDashboard: React.FC = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const [dateFilter, setDateFilter] = useState<DateFilter>('this_month');
  const [scope, setScope] = useState<'my' | 'all'>(isManagerRole(role) ? 'all' : 'my');
  const range = getDateRange(dateFilter);
  const canSeeFinance = isFinanceRole(role);

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ['deals-dashboard', tenantId, dateFilter, scope, user?.id],
    enabled: !!tenantId && !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      let q = supabase
        .from('closures')
        .select('id, payment_status, amount, currency, created_at, sales_executive_id, created_by, delivery_owner_id, business_name, deal_probability, is_archived')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false)
        .gte('created_at', range.from.toISOString())
        .lte('created_at', range.to.toISOString());

      if (scope === 'my' && user?.id) {
        q = q.or(`sales_executive_id.eq.${user.id},created_by.eq.${user.id},delivery_owner_id.eq.${user.id}`);
      }
      const { data, error } = await q.order('created_at', { ascending: false });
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
    const total = deals.length;
    const won = deals.filter((d: any) => d.payment_status === 'paid' || d.payment_status === 'partial').length;
    const active = deals.filter((d: any) => d.payment_status === 'pending').length;
    const lost = deals.filter((d: any) => d.payment_status === 'cancelled' || d.payment_status === 'refunded').length;
    const totalRevenue = deals.reduce((sum: number, d: any) => sum + (d.amount || 0), 0);
    const pipelineValue = deals.filter((d: any) => d.payment_status === 'pending').reduce((sum: number, d: any) => sum + (d.amount || 0), 0);
    return { total, won, active, lost, totalRevenue, pipelineValue };
  }, [deals]);

  // Payment status distribution
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    deals.forEach((d: any) => {
      const label = PAYMENT_STATUS_LABELS[d.payment_status as keyof typeof PAYMENT_STATUS_LABELS] || d.payment_status;
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [deals]);

  // Revenue trend
  const revenueTrend = useMemo(() => {
    const months = eachMonthOfInterval({ start: range.from, end: range.to });
    if (months.length <= 1) {
      const days = eachDayOfInterval({ start: range.from, end: range.to });
      return days.map(d => ({
        label: format(d, 'dd MMM'),
        revenue: deals.filter((deal: any) => isSameDay(new Date(deal.created_at), d)).reduce((s: number, deal: any) => s + (deal.amount || 0), 0),
        count: deals.filter((deal: any) => isSameDay(new Date(deal.created_at), d)).length,
      }));
    }
    return months.map(m => ({
      label: format(m, 'MMM yy'),
      revenue: deals.filter((deal: any) => isSameMonth(new Date(deal.created_at), m)).reduce((s: number, deal: any) => s + (deal.amount || 0), 0),
      count: deals.filter((deal: any) => isSameMonth(new Date(deal.created_at), m)).length,
    }));
  }, [deals, range]);

  // User-wise performance
  const userPerformance = useMemo(() => {
    const userMap: Record<string, { total: number; won: number; revenue: number }> = {};
    deals.forEach((d: any) => {
      const uid = d.sales_executive_id || d.created_by;
      if (!uid) return;
      if (!userMap[uid]) userMap[uid] = { total: 0, won: 0, revenue: 0 };
      userMap[uid].total++;
      if (d.payment_status === 'paid' || d.payment_status === 'partial') {
        userMap[uid].won++;
        userMap[uid].revenue += d.amount || 0;
      }
    });
    return Object.entries(userMap)
      .map(([id, d]) => ({ name: profileMap[id] || 'Unknown', ...d, winRate: d.total > 0 ? Math.round((d.won / d.total) * 100) : 0 }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }, [deals, profileMap]);

  const cards = [
    { title: 'Total Deals', value: stats.total, icon: Briefcase, color: 'text-primary' },
    { title: 'Active Deals', value: stats.active, icon: ArrowRightCircle, color: 'text-blue-500' },
    { title: 'Won Deals', value: stats.won, icon: CheckCircle, color: 'text-green-600' },
    { title: 'Lost Deals', value: stats.lost, icon: XCircle, color: 'text-red-500' },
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
        {isManagerRole(role) && (
          <Select value={scope} onValueChange={(v) => setScope(v as 'my' | 'all')}>
            <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="my" className="text-xs">My Deals</SelectItem>
              <SelectItem value="all" className="text-xs">All Deals</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Badge variant="outline" className="text-xs">
          {format(range.from, 'dd MMM')} – {format(range.to, 'dd MMM yyyy')}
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
                  <BarChart3 className="h-4 w-4 text-amber-500" />
                  <span className="text-lg font-bold">{formatCurrency(stats.pipelineValue)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">Pipeline Value</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Deal Stage Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={statusDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {statusDistribution.map((_, i) => (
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

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{canSeeFinance ? 'Revenue Trend' : 'Deal Trend'}</CardTitle>
          </CardHeader>
          <CardContent>
            {revenueTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                {canSeeFinance ? (
                  <BarChart data={revenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <RechartsTooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Revenue" />
                  </BarChart>
                ) : (
                  <LineChart data={revenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <RechartsTooltip />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} name="Deals" />
                  </LineChart>
                )}
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Performance */}
      {userPerformance.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              {scope === 'my' ? 'My Deal Performance' : 'User-wise Performance'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">User</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Deals</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Won</th>
                    {canSeeFinance && <th className="text-center py-2 px-2 font-medium text-muted-foreground">Revenue</th>}
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Win Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {userPerformance.map((u) => (
                    <tr key={u.name} className="border-b border-muted/50">
                      <td className="py-2 px-2 font-medium">{u.name}</td>
                      <td className="py-2 px-2 text-center">{u.total}</td>
                      <td className="py-2 px-2 text-center">
                        <Badge className="bg-green-100 text-green-700 text-[10px]">{u.won}</Badge>
                      </td>
                      {canSeeFinance && <td className="py-2 px-2 text-center">{formatCurrency(u.revenue)}</td>}
                      <td className="py-2 px-2 text-center">{u.winRate}%</td>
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

export default DealsDashboard;
