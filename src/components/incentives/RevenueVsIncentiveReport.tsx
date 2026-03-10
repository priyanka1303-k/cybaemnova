import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClosures } from '@/hooks/useClosures';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DollarSign, TrendingUp, Download, Loader2 } from 'lucide-react';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';

const RevenueVsIncentiveReport: React.FC = () => {
  const { role } = useAuth();
  const { closures = [], isLoading: closuresLoading } = useClosures();
  const { trackingRecords, isLoading: trackingLoading } = useIncentiveEngine();
  const { users } = useUsers();
  const [period, setPeriod] = useState('6');

  const monthsBack = parseInt(period);

  const reportData = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: monthsBack }, (_, i) => {
      const d = subMonths(now, monthsBack - 1 - i);
      const mStart = startOfMonth(d);
      const mEnd = endOfMonth(d);

      const monthRevenue = closures
        .filter(c => new Date(c.created_at) >= mStart && new Date(c.created_at) <= mEnd)
        .reduce((sum, c) => sum + (c.amount || 0), 0);

      const monthIncentives = trackingRecords
        .filter(t => {
          const pStart = new Date(t.period_start);
          return pStart >= mStart && pStart <= mEnd;
        })
        .reduce((sum, t) => sum + t.calculated_incentive, 0);

      return {
        month: format(d, 'MMM yyyy'),
        revenue: monthRevenue,
        incentives: monthIncentives,
        ratio: monthRevenue > 0 ? ((monthIncentives / monthRevenue) * 100).toFixed(1) : '0',
      };
    });

    const totalRevenue = months.reduce((s, m) => s + m.revenue, 0);
    const totalIncentives = months.reduce((s, m) => s + m.incentives, 0);
    const overallRatio = totalRevenue > 0 ? ((totalIncentives / totalRevenue) * 100).toFixed(1) : '0';

    // Per-user breakdown
    const userBreakdown = users
      .filter(u => u.role === 'sales_executive' || u.role === 'sales_manager')
      .map(u => {
        const userRevenue = closures
          .filter(c => c.sales_executive_id === u.id)
          .reduce((sum, c) => sum + (c.amount || 0), 0);
        const userIncentives = trackingRecords
          .filter(t => t.user_id === u.id)
          .reduce((sum, t) => sum + t.calculated_incentive, 0);
        return {
          name: u.full_name,
          revenue: userRevenue,
          incentives: userIncentives,
          ratio: userRevenue > 0 ? ((userIncentives / userRevenue) * 100).toFixed(1) : '0',
        };
      })
      .filter(u => u.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue);

    return { months, totalRevenue, totalIncentives, overallRatio, userBreakdown };
  }, [closures, trackingRecords, users, monthsBack]);

  const handleExport = () => {
    const headers = ['Month', 'Revenue', 'Incentives Paid', 'Ratio %'];
    const rows = reportData.months.map(m => [m.month, m.revenue, m.incentives, m.ratio]);
    rows.push(['TOTAL', reportData.totalRevenue, reportData.totalIncentives, reportData.overallRatio]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-vs-incentives-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (closuresLoading || trackingLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Revenue vs Incentive Report
          </h2>
          <p className="text-sm text-muted-foreground">Compare generated revenue with paid incentives</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">Last 3 Months</SelectItem>
              <SelectItem value="6">Last 6 Months</SelectItem>
              <SelectItem value="12">Last 12 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Total Revenue</p>
            <p className="text-2xl font-bold">{formatCurrency(reportData.totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Total Incentives Paid</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(reportData.totalIncentives)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Incentive-to-Revenue Ratio</p>
            <p className="text-2xl font-bold">{reportData.overallRatio}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Monthly Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={reportData.months}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} strokeOpacity={0.5} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => formatCurrency(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: any) => formatCurrency(Number(v))} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="incentives" name="Incentives" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Per-User Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">User-wise Revenue vs Incentives</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Incentives</TableHead>
                <TableHead className="text-right">Ratio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.userBreakdown.map(u => (
                <TableRow key={u.name}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-right">{formatCurrency(u.revenue)}</TableCell>
                  <TableCell className="text-right text-primary font-medium">{formatCurrency(u.incentives)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">{u.ratio}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {reportData.userBreakdown.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No data</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default RevenueVsIncentiveReport;
