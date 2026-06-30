import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { isManagerRole, isFinanceRole, CALL_STATUS_LABELS } from '@/types/crm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users, CheckCircle, PhoneCall, RefreshCw, ArrowRightCircle,
  TrendingUp, User, Flame,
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

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(142, 71%, 45%)',
  'hsl(25, 95%, 53%)',
  'hsl(0, 84%, 60%)',
  'hsl(217, 91%, 60%)',
  'hsl(270, 70%, 60%)',
];

type DateFilter = 'today' | 'this_month' | 'last_month' | 'this_quarter' | 'last_quarter' | 'this_year' | 'all';

const DATE_LABELS: Record<DateFilter, string> = {
  today: 'Today',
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
    case 'today': return { from: startOfDay(now), to: endOfDay(now) };
    case 'this_month': return { from: startOfMonth(now), to: endOfDay(now) };
    case 'last_month': { const prev = subMonths(now, 1); return { from: startOfMonth(prev), to: endOfMonth(prev) }; }
    case 'this_quarter': return { from: startOfQuarter(now), to: endOfDay(now) };
    case 'last_quarter': { const prev = subQuarters(now, 1); return { from: startOfQuarter(prev), to: endOfQuarter(prev) }; }
    case 'this_year': return { from: startOfYear(now), to: endOfDay(now) };
    case 'all': return { from: new Date('2020-01-01'), to: endOfDay(now) };
  }
}

interface LeadsDashboardProps {
  onFilterClick?: (statusTab: string) => void;
}

const LeadsDashboard: React.FC<LeadsDashboardProps> = ({ onFilterClick }) => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const [dateFilter, setDateFilter] = useState<DateFilter>('this_month');
  const [scope, setScope] = useState<'my' | 'all'>(isManagerRole(role) ? 'all' : 'my');
  const range = getDateRange(dateFilter);

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['leads-dashboard', tenantId, dateFilter, scope, user?.id],
    enabled: !!tenantId && !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      let q = supabase
        .from('leads')
        .select('id, call_status, lead_source, lead_priority, created_at, assigned_to, created_by_user_id, source_created_by, expected_amount, is_converted')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false)
        .gte('created_at', range.from.toISOString())
        .lte('created_at', range.to.toISOString());

      if (scope === 'my' && user?.id) {
        q = q.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id},source_created_by.eq.${user.id}`);
      }
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch profiles for user names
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
    const total = leads.length;
    const qualified = leads.filter((l: any) => ['interested', 'qualified', 'meeting_scheduled', 'requirement_discussion'].includes(l.call_status)).length;
    const newLeads = leads.filter((l: any) => l.call_status === 'new' || l.call_status === 'not_connected').length;
    const followUp = leads.filter((l: any) => l.call_status === 'follow_up' || l.call_status === 'contacted').length;
    const converted = leads.filter((l: any) => l.call_status === 'won' || l.call_status === 'converted_to_deal' || l.is_converted).length;
    const myProspectLeads = user ? leads.filter((l: any) => l.source_created_by === user.id).length : 0;
    return { total, qualified, newLeads, followUp, converted, myProspectLeads };
  }, [leads, user]);

  // Status distribution for pie chart
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach((l: any) => {
      const label = CALL_STATUS_LABELS[l.call_status as keyof typeof CALL_STATUS_LABELS] || l.call_status;
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [leads]);

  // Monthly trend
  const monthlyTrend = useMemo(() => {
    const months = eachMonthOfInterval({ start: range.from, end: range.to });
    if (months.length <= 1) {
      const days = eachDayOfInterval({ start: range.from, end: range.to });
      return days.map(d => ({
        label: format(d, 'dd MMM'),
        total: leads.filter((l: any) => isSameDay(new Date(l.created_at), d)).length,
        qualified: leads.filter((l: any) =>
          isSameDay(new Date(l.created_at), d) &&
          ['interested', 'qualified', 'meeting_scheduled'].includes(l.call_status)
        ).length,
      }));
    }
    return months.map(m => ({
      label: format(m, 'MMM yy'),
      total: leads.filter((l: any) => isSameMonth(new Date(l.created_at), m)).length,
      qualified: leads.filter((l: any) =>
        isSameMonth(new Date(l.created_at), m) &&
        ['interested', 'qualified', 'meeting_scheduled'].includes(l.call_status)
      ).length,
    }));
  }, [leads, range]);

  // User-wise performance
  const userPerformance = useMemo(() => {
    const userMap: Record<string, { total: number; qualified: number; converted: number }> = {};
    leads.forEach((l: any) => {
      const uid = l.assigned_to || l.created_by_user_id;
      if (!uid) return;
      if (!userMap[uid]) userMap[uid] = { total: 0, qualified: 0, converted: 0 };
      userMap[uid].total++;
      if (['interested', 'qualified', 'meeting_scheduled', 'requirement_discussion'].includes(l.call_status)) userMap[uid].qualified++;
      if (l.call_status === 'won' || l.call_status === 'converted_to_deal' || l.is_converted) userMap[uid].converted++;
    });
    return Object.entries(userMap)
      .map(([id, d]) => ({ name: profileMap[id] || 'Unknown', ...d, rate: d.total > 0 ? Math.round((d.converted / d.total) * 100) : 0 }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [leads, profileMap]);

  const cards = [
    { title: 'Total Prospects', value: stats.total, icon: Users, color: 'text-primary', tab: 'all' },
    { title: 'Qualified', value: stats.qualified, icon: CheckCircle, color: 'text-green-600', tab: 'requirement_discussion' },
    { title: 'New Prospects', value: stats.newLeads, icon: Flame, color: 'text-blue-500', tab: 'new_not_contacted' },
    { title: 'Follow-up', value: stats.followUp, icon: RefreshCw, color: 'text-amber-500', tab: 'connected_followup' },
    { title: 'Converted', value: stats.converted, icon: ArrowRightCircle, color: 'text-purple-500', tab: 'converted_to_deal' },
    { title: 'From My Prospects', value: stats.myProspectLeads, icon: User, color: 'text-teal-500', tab: 'all' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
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
              <SelectItem value="my" className="text-xs">My Prospects</SelectItem>
              <SelectItem value="all" className="text-xs">All Prospects</SelectItem>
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
          <Card
            key={c.title}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onFilterClick?.(c.tab)}
          >
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-1">
                <c.icon className={`h-4 w-4 ${c.color}`} />
                <span className="text-xl font-bold">{c.value}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">{c.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Status Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Prospect Status Distribution</CardTitle>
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
              <p className="text-sm text-muted-foreground text-center py-8">No data for selected period</p>
            )}
          </CardContent>
        </Card>

        {/* Monthly Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Prospect Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <RechartsTooltip />
                  <Line type="monotone" dataKey="total" stroke="hsl(var(--primary))" strokeWidth={2} name="Total" />
                  <Line type="monotone" dataKey="qualified" stroke="hsl(142, 71%, 45%)" strokeWidth={2} name="Qualified" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No data for selected period</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Performance */}
      {(isManagerRole(role) || scope === 'my') && userPerformance.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              {scope === 'my' ? 'My Performance' : 'User-wise Performance'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">User</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Total</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Qualified</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Converted</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {userPerformance.map((u) => (
                    <tr key={u.name} className="border-b border-muted/50">
                      <td className="py-2 px-2 font-medium">{u.name}</td>
                      <td className="py-2 px-2 text-center">{u.total}</td>
                      <td className="py-2 px-2 text-center">
                        <Badge variant="secondary" className="text-[10px]">{u.qualified}</Badge>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Badge className="bg-green-100 text-green-700 text-[10px]">{u.converted}</Badge>
                      </td>
                      <td className="py-2 px-2 text-center">{u.rate}%</td>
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

export default LeadsDashboard;
