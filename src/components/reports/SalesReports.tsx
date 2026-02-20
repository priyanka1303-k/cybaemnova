import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Users, TrendingUp, Clock, Target, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';

interface Props { filters: Record<string, string>; }

const STATUS_COLORS: Record<string, string> = {
  closed: 'hsl(var(--success))',
  lost: 'hsl(var(--destructive))',
  interested: 'hsl(var(--primary))',
  call_back: 'hsl(var(--warning))',
  not_connected: 'hsl(var(--muted-foreground))',
  default: 'hsl(var(--chart-3))',
};

const SalesReports: React.FC<Props> = ({ filters }) => {
  const {
    isLoading, totalLeads, closedLeads, lostLeads, conversionRate,
    avgDealSize, leadsBySource, leadsByStatus, topReps, lostReasons,
    monthlyTrend, fmtL,
  } = useReportData(filters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  const statusPieData = leadsByStatus.map(s => ({
    ...s,
    color: STATUS_COLORS[s.name] ?? STATUS_COLORS.default,
  }));

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Leads" value={String(totalLeads)} icon={Users} />
        <KPICard label="Lead Conversion" value={`${conversionRate}%`} positive={conversionRate > 30} icon={TrendingUp} />
        <KPICard label="Closed Leads" value={String(closedLeads)} positive icon={Target} />
        <KPICard label="Avg Deal Size" value={fmtL(avgDealSize)} icon={Clock} />
      </div>

      {/* Leads by Source */}
      <ReportCard title="Leads by Source" subtitle="Volume and conversion rate per channel">
        {leadsBySource.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No lead data in this period</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={leadsBySource} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} strokeOpacity={0.5} />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="source" type="category" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={90} axisLine={false} tickLine={false} tickFormatter={v => v.replace(/_/g, ' ')} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" name="Leads" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              <Bar dataKey="conversion" name="Conv. %" fill="hsl(var(--chart-2))" opacity={0.7} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Lead Status */}
        <ReportCard title="Leads by Status" subtitle="Current distribution">
          {statusPieData.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No data available</div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="relative flex-shrink-0">
                <ResponsiveContainer width={140} height={140}>
                  <PieChart>
                    <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value" paddingAngle={2}>
                      {statusPieData.map((entry, i) => <Cell key={i} fill={entry.color} strokeWidth={0} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {statusPieData.slice(0, 6).map(d => (
                  <div key={d.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-sm" style={{ background: d.color }} />
                      <span className="text-xs capitalize">{d.name.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="text-xs font-bold">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ReportCard>

        {/* Lost Reason Analysis */}
        <ReportCard title="Lost Reason Analysis" subtitle="Why leads were lost">
          {lostReasons.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
              {lostLeads === 0 ? '🎉 No lost leads in this period!' : 'No reason data recorded'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {lostReasons.map(r => (
                <div key={r.reason}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{r.reason}</span>
                    <span className="text-muted-foreground">{r.count} leads · {r.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-destructive/70" style={{ width: `${r.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ReportCard>
      </div>

      {/* Sales Rep Activity */}
      <ReportCard title="Sales Rep Performance" subtitle="Leads handled and close rate per rep">
        {topReps.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No rep data available</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Rep</TableHead>
                  <TableHead className="text-xs text-right">Leads</TableHead>
                  <TableHead className="text-xs text-right">Closed</TableHead>
                  <TableHead className="text-xs text-right">Conv. Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topReps.map(r => (
                  <TableRow key={r.name}>
                    <TableCell className="text-xs font-medium">{r.name}</TableCell>
                    <TableCell className="text-xs text-right">{r.leads}</TableCell>
                    <TableCell className="text-xs text-right">{r.closed}</TableCell>
                    <TableCell className="text-xs text-right">
                      <Badge variant={r.rate >= 50 ? 'default' : 'secondary'} className="text-[10px]">{r.rate}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>

      {/* Monthly Trend Table */}
      <ReportCard title="Monthly Lead Trend" subtitle="Leads and closures over last 6 months">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Month</TableHead>
                <TableHead className="text-xs text-right">Leads</TableHead>
                <TableHead className="text-xs text-right">Closures</TableHead>
                <TableHead className="text-xs text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyTrend.map(m => (
                <TableRow key={m.month}>
                  <TableCell className="text-xs font-medium">{m.month}</TableCell>
                  <TableCell className="text-xs text-right">{m.leads}</TableCell>
                  <TableCell className="text-xs text-right">{m.closures}</TableCell>
                  <TableCell className="text-xs text-right font-semibold text-primary">{fmtL(m.revenue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
};

export default SalesReports;
