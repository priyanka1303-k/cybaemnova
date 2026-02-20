import React from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { BarChart3, TrendingUp, Clock, Target, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';

interface Props { filters: Record<string, string>; }

const PipelineReports: React.FC<Props> = ({ filters }) => {
  const {
    isLoading, totalLeads, closedLeads, lostLeads, totalDealsValue,
    conversionRate, monthlyTrend, leadsBySource, fmtL,
  } = useReportData(filters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  // Stage drop-off based on real data
  const stageDropoff = [
    { stage: 'Total Leads Created', count: totalLeads, rate: 100 },
    { stage: 'Leads → Closed', count: closedLeads, rate: totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0 },
    { stage: 'Leads → Lost', count: lostLeads, rate: totalLeads > 0 ? Math.round((lostLeads / totalLeads) * 100) : 0 },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Pipeline Value" value={fmtL(totalDealsValue)} icon={BarChart3} />
        <KPICard label="Total Leads" value={String(totalLeads)} icon={Target} />
        <KPICard label="Conversion Rate" value={`${conversionRate}%`} positive={conversionRate > 30} icon={TrendingUp} />
        <KPICard label="Closed Leads" value={String(closedLeads)} positive icon={Clock} />
      </div>

      {/* Revenue Trend */}
      <ReportCard title="Revenue Trend — Last 6 Months" subtitle="Actual revenue from closed deals">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={monthlyTrend}>
            <defs>
              <linearGradient id="fw" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => fmtL(v)} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              formatter={(v: any) => fmtL(Number(v))}
            />
            <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#fw)" strokeWidth={2.5} name="Revenue" dot={{ r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Stage analysis */}
        <ReportCard title="Lead Outcome Analysis" subtitle="How leads are progressing">
          <div className="space-y-4">
            {stageDropoff.map((s, i) => (
              <div key={s.stage}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium">{s.stage}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{s.count}</span>
                    <span className="text-muted-foreground">({s.rate}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${s.rate}%`,
                      background: i === 0 ? 'hsl(var(--primary))' : i === 1 ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ReportCard>

        {/* Leads by Source chart */}
        <ReportCard title="Pipeline by Source" subtitle="Lead volume per acquisition channel">
          {leadsBySource.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No data in this period</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={leadsBySource.slice(0, 6)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} strokeOpacity={0.4} />
                <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="source" type="category" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} width={85} axisLine={false} tickLine={false} tickFormatter={v => v.replace(/_/g, ' ')} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" name="Leads" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ReportCard>
      </div>

      {/* Monthly Summary Table */}
      <ReportCard title="Monthly Pipeline Summary" subtitle="Month-by-month lead and closure breakdown" badge="Live">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Month</TableHead>
                <TableHead className="text-xs text-right">Leads</TableHead>
                <TableHead className="text-xs text-right">Closures</TableHead>
                <TableHead className="text-xs text-right">Revenue</TableHead>
                <TableHead className="text-xs text-right">Close Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyTrend.map(m => {
                const rate = m.leads > 0 ? Math.round((m.closures / m.leads) * 100) : 0;
                return (
                  <TableRow key={m.month}>
                    <TableCell className="text-xs font-medium">{m.month}</TableCell>
                    <TableCell className="text-xs text-right">{m.leads}</TableCell>
                    <TableCell className="text-xs text-right">{m.closures}</TableCell>
                    <TableCell className="text-xs text-right font-semibold text-primary">{fmtL(m.revenue)}</TableCell>
                    <TableCell className="text-xs text-right">
                      <Badge variant={rate >= 30 ? 'default' : 'secondary'} className="text-[10px]">{rate}%</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
};

export default PipelineReports;
