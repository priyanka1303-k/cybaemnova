import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { CreditCard, TrendingUp, DollarSign, Activity, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';

interface Props { filters: Record<string, string>; }

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--destructive))'];

const BillingReports: React.FC<Props> = ({ filters }) => {
  const { closures, monthlyTrend, receivedRevenue, totalDealsValue, isLoading, fmtL } = useReportData(filters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  // Payment status breakdown
  const paymentStatusMap: Record<string, number> = {};
  closures.forEach(c => {
    const s = c.payment_status ?? 'unknown';
    paymentStatusMap[s] = (paymentStatusMap[s] ?? 0) + 1;
  });
  const paymentStatusData = Object.entries(paymentStatusMap).map(([name, value], i) => ({
    name: name.replace(/_/g, ' '),
    value,
    color: COLORS[i % COLORS.length],
  }));

  // Revenue by month (reuse monthlyTrend)
  const totalReceived = receivedRevenue;
  const totalPending = totalDealsValue - receivedRevenue;
  const receiptRate = totalDealsValue > 0 ? Math.round((receivedRevenue / totalDealsValue) * 100) : 0;
  const avgDeal = closures.length > 0 ? Math.round(totalDealsValue / closures.length) : 0;

  // Recent deals
  const recentDeals = closures.slice(0, 8);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Revenue" value={fmtL(totalDealsValue)} positive icon={DollarSign} />
        <KPICard label="Received" value={fmtL(totalReceived)} positive icon={Activity} />
        <KPICard label="Pending Collection" value={fmtL(totalPending)} positive={totalPending === 0} icon={CreditCard} />
        <KPICard label="Receipt Rate" value={`${receiptRate}%`} positive={receiptRate >= 70} icon={TrendingUp} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Revenue Trend */}
        <ReportCard title="Revenue Trend (6 Months)" subtitle="Monthly deal revenue" badge="Live">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => fmtL(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: any) => fmtL(Number(v))} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} name="Revenue" />
            </LineChart>
          </ResponsiveContainer>
        </ReportCard>

        {/* Payment Status Pie */}
        <ReportCard title="Payment Status Distribution" subtitle="All deals by payment status" badge="Live">
          {paymentStatusData.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No deal data available</div>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={140} height={140}>
                <PieChart>
                  <Pie data={paymentStatusData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value">
                    {paymentStatusData.map((entry, i) => <Cell key={i} fill={entry.color} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {paymentStatusData.map(d => (
                  <div key={d.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                      <span className="text-xs capitalize">{d.name}</span>
                    </div>
                    <span className="text-xs font-bold">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ReportCard>
      </div>

      {/* Monthly Revenue Bar */}
      <ReportCard title="Monthly Revenue vs Closures" subtitle="Deal volume and revenue by month">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthlyTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="rev" tickFormatter={v => fmtL(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="count" orientation="right" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v: any, name) => name === 'Revenue' ? fmtL(Number(v)) : v} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
            <Bar yAxisId="rev" dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="count" dataKey="closures" name="Deals" fill="hsl(var(--chart-2))" opacity={0.7} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ReportCard>

      {/* Recent Deals */}
      <ReportCard title="Recent Deals" subtitle="Latest closed deals and payment status" badge="Live">
        {recentDeals.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No deals in this period</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Deal</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs">Payment Status</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentDeals.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="text-xs font-medium max-w-[160px] truncate">{(d as any).business_name || 'Unnamed Deal'}</TableCell>
                    <TableCell className="text-xs text-right font-semibold text-primary">{fmtL(d.amount ?? 0)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={d.payment_status === 'received' ? 'default' : d.payment_status === 'overdue' ? 'destructive' : 'secondary'}
                        className="text-[10px] capitalize"
                      >
                        {(d.payment_status ?? 'pending').replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(d.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>
    </div>
  );
};

export default BillingReports;
