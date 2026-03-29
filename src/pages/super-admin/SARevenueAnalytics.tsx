import React from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRevenueAnalytics } from '@/hooks/useRevenueAnalytics';
import { DollarSign, TrendingUp, AlertCircle, FileText, Globe, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

const SARevenueAnalytics: React.FC = () => {
  const { revenueByCountry, mrrTracking, invoiceStats } = useRevenueAnalytics();
  const stats = invoiceStats.data;
  const countries = revenueByCountry.data || [];
  const mrrData = mrrTracking.data || [];

  const formatCurrency = (val: number) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
    return `₹${val.toLocaleString()}`;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <TrendingUp className="h-6 w-6" /> Revenue Analytics
          </h1>
          <p className="text-sm text-muted-foreground">Global revenue, MRR/ARR tracking, and country breakdown</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <DollarSign className="h-3.5 w-3.5" /> Total Revenue
              </div>
              <p className="text-2xl font-bold">{formatCurrency(stats?.totalRevenue || 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <TrendingUp className="h-3.5 w-3.5" /> MRR
              </div>
              <p className="text-2xl font-bold">{formatCurrency(stats?.mrr || 0)}</p>
              <p className="text-xs text-muted-foreground">ARR: {formatCurrency(stats?.arr || 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <FileText className="h-3.5 w-3.5" /> Invoices
              </div>
              <p className="text-2xl font-bold">{stats?.totalInvoices || 0}</p>
              <p className="text-xs text-muted-foreground">Pending: {formatCurrency(stats?.pendingRevenue || 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <AlertCircle className="h-3.5 w-3.5" /> Overdue
              </div>
              <p className="text-2xl font-bold text-destructive">{stats?.overdueCount || 0}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by Country */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="h-4 w-4" /> Revenue by Country
              </CardTitle>
            </CardHeader>
            <CardContent>
              {countries.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={countries}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="country_code" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      formatter={(val: number) => [formatCurrency(val), 'Revenue']}
                    />
                    <Bar dataKey="total_revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                  No revenue data yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Country Distribution Pie */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" /> Revenue Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {countries.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={countries}
                      cx="50%" cy="50%"
                      outerRadius={100}
                      dataKey="total_revenue"
                      nameKey="country_code"
                      label={({ country_code, percent }) => `${country_code} ${(percent * 100).toFixed(0)}%`}
                    >
                      {countries.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* MRR Trend */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4" /> MRR Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              {mrrData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={mrrData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      formatter={(val: number) => [formatCurrency(val), 'MRR']}
                    />
                    <Line type="monotone" dataKey="mrr" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                  MRR data will appear after first subscription invoices
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Country Revenue Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Country Revenue Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Country</th>
                    <th className="text-left py-2 font-medium">Currency</th>
                    <th className="text-right py-2 font-medium">Invoices</th>
                    <th className="text-right py-2 font-medium">Revenue</th>
                    <th className="text-right py-2 font-medium">Tax Collected</th>
                    <th className="text-right py-2 font-medium">This Month</th>
                  </tr>
                </thead>
                <tbody>
                  {countries.length > 0 ? countries.map((c) => (
                    <tr key={c.country_code} className="border-b last:border-0">
                      <td className="py-2">
                        <Badge variant="outline">{c.country_code}</Badge>
                      </td>
                      <td className="py-2">{c.currency}</td>
                      <td className="py-2 text-right">{c.invoice_count}</td>
                      <td className="py-2 text-right font-medium">{Number(c.total_revenue).toLocaleString()}</td>
                      <td className="py-2 text-right text-muted-foreground">{Number(c.total_tax).toLocaleString()}</td>
                      <td className="py-2 text-right">{Number(c.current_month_revenue).toLocaleString()}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">No revenue data yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  );
};

export default SARevenueAnalytics;
