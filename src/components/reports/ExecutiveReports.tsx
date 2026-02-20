import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Line, Legend 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Users, Target, Award,
  Briefcase, BarChart3, Star, Building2, UserCheck, Activity, Loader2
} from 'lucide-react';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { useReportData } from '@/hooks/useReportData';

interface Props { filters: Record<string, string>; }

const FUNNEL_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--warning))',
  'hsl(var(--success))',
];

const ExecutiveReports: React.FC<Props> = ({ filters }) => {
  const {
    isLoading, totalLeads, closedLeads, lostLeads, conversionRate,
    totalDealsValue, receivedRevenue, avgDealSize, monthlyTrend,
    topReps, winLossData, leadsBySource, fmtL,
  } = useReportData(filters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  const winRate = (totalLeads > 0 && (closedLeads + lostLeads) > 0)
    ? Math.round((closedLeads / (closedLeads + lostLeads)) * 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* KPI Rows */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard label="Total Revenue" value={fmtL(receivedRevenue)} icon={DollarSign} />
        <KPICard label="Pipeline Value" value={fmtL(totalDealsValue)} icon={BarChart3} />
        <KPICard label="Total Deals" value={String(closedLeads)} icon={Target} />
        <KPICard label="Total Leads" value={String(totalLeads)} icon={Users} />
        <KPICard label="Win Rate" value={`${winRate}%`} positive={winRate > 50} icon={Activity} />
        <KPICard label="Avg Deal Size" value={fmtL(avgDealSize)} icon={Briefcase} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard label="Conversion Rate" value={`${conversionRate}%`} positive={conversionRate > 30} icon={TrendingUp} />
        <KPICard label="Total Clients" value={String(closedLeads)} icon={Building2} />
        <KPICard label="Leads Closed" value={String(closedLeads)} positive icon={UserCheck} />
        <KPICard label="Leads Lost" value={String(lostLeads)} positive={false} icon={TrendingDown} />
        <KPICard label="Active Reps" value={String(topReps.length)} icon={Users} />
        <KPICard label="Lead Sources" value={String(leadsBySource.length)} icon={Star} />
      </div>

      {/* Revenue Trend */}
      <ReportCard title="Revenue & Leads Trend" subtitle="Last 6 months performance" badge="Live">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={monthlyTrend}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="leads" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.15} />
                <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="rev" tickFormatter={v => fmtL(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="leads" orientation="right" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              formatter={(v: any, name: string) => name === 'Revenue' ? fmtL(Number(v)) : v}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Area yAxisId="rev" type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#rev)" strokeWidth={2.5} name="Revenue" dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
            <Area yAxisId="leads" type="monotone" dataKey="leads" stroke="hsl(var(--chart-2))" fill="url(#leads)" strokeWidth={2} name="Leads" dot={{ r: 3, fill: 'hsl(var(--chart-2))' }} />
          </AreaChart>
        </ResponsiveContainer>
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Win/Loss */}
        <ReportCard title="Deal Win Rate" subtitle="Won vs Lost leads">
          <div className="flex items-center gap-4">
            <div className="relative flex-shrink-0">
              <ResponsiveContainer width={150} height={150}>
                <PieChart>
                  <Pie data={winLossData} cx="50%" cy="50%" innerRadius={42} outerRadius={66} dataKey="value" paddingAngle={3}>
                    {winLossData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v} leads`} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="text-xl font-bold text-foreground">{winRate}%</div>
                  <div className="text-[10px] text-muted-foreground">Win Rate</div>
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-3">
              {winLossData.map(d => (
                <div key={d.name} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-sm" style={{ background: d.color }} />
                    <span className="text-xs font-medium">{d.name}</span>
                  </div>
                  <span className="text-sm font-bold">{d.value}</span>
                </div>
              ))}
              <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                Based on <span className="font-semibold text-foreground">{closedLeads + lostLeads}</span> total decided leads
              </div>
            </div>
          </div>
        </ReportCard>

        {/* Leads by Source */}
        <ReportCard title="Leads by Source" subtitle="Volume per acquisition channel">
          {leadsBySource.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No lead data in this period</div>
          ) : (
            <div className="space-y-2.5">
              {leadsBySource.slice(0, 5).map((src, i) => (
                <div key={src.source}>
                  <div className="flex justify-between text-xs mb-1">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ background: FUNNEL_COLORS[i % FUNNEL_COLORS.length] }} />
                      <span className="font-medium capitalize">{src.source.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="text-muted-foreground">{src.count} leads · {src.conversion}% conv.</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.round((src.count / (leadsBySource[0]?.count || 1)) * 100)}%`, background: FUNNEL_COLORS[i % FUNNEL_COLORS.length] }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ReportCard>
      </div>

      {/* Top Sales Reps */}
      <ReportCard title="Top Sales Performers" subtitle="Ranked by closed leads">
        {topReps.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No sales rep data available</div>
        ) : (
          <div className="space-y-3.5">
            {topReps.map((rep, i) => (
              <div key={rep.name} className="flex items-center gap-3">
                <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
                  i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-slate-400' : i === 2 ? 'bg-amber-600' : 'bg-muted-foreground'
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold truncate">{rep.name}</span>
                    <span className="text-muted-foreground ml-2">{rep.closed} closed · {rep.rate}% rate</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70" style={{ width: `${rep.rate}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ReportCard>

      {/* Monthly closures bar */}
      <ReportCard title="Monthly Closures vs Leads" subtitle="Volume comparison across last 6 months" badge="6 months">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthlyTrend} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="leads" name="Leads" fill="hsl(var(--primary))" opacity={0.7} radius={[4, 4, 0, 0]} />
            <Bar dataKey="closures" name="Closures" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ReportCard>
    </div>
  );
};

export default ExecutiveReports;
