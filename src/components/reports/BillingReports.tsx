import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { CreditCard, TrendingUp, Users, AlertCircle, DollarSign, Activity } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const mrrData = [
  { month: 'Sep', mrr: 380000 },
  { month: 'Oct', mrr: 395000 },
  { month: 'Nov', mrr: 420000 },
  { month: 'Dec', mrr: 445000 },
  { month: 'Jan', mrr: 465000 },
  { month: 'Feb', mrr: 480000 },
];

const planDistribution = [
  { name: 'Starter', value: 42, color: 'hsl(var(--muted-foreground))' },
  { name: 'Growth', value: 31, color: 'hsl(var(--primary))' },
  { name: 'Enterprise', value: 18, color: 'hsl(var(--chart-2))' },
  { name: 'Trial', value: 9, color: 'hsl(var(--chart-4))' },
];

const invoices = [
  { tenant: 'TechCorp Solutions', amount: 48000, status: 'Paid', date: 'Feb 01' },
  { tenant: 'GlobalIT Services', amount: 28000, status: 'Pending', date: 'Feb 05' },
  { tenant: 'StartupXYZ', amount: 12000, status: 'Overdue', date: 'Jan 25' },
  { tenant: 'FinanceHub Ltd', amount: 28000, status: 'Paid', date: 'Feb 02' },
  { tenant: 'RetailGroup', amount: 18000, status: 'Pending', date: 'Feb 10' },
];

const fmt = (n: number) => `₹${(n / 1000).toFixed(0)}K`;

const BillingReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="MRR" value="₹4.8L" change="+8.3% MoM" positive icon={Activity} />
      <KPICard label="Active Tenants" value="100" change="+8 this month" positive icon={Users} />
      <KPICard label="Trial → Paid" value="31%" change="+3%" positive icon={TrendingUp} />
      <KPICard label="Billing Failure" value="2.1%" change="-0.4%" positive icon={AlertCircle} />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* MRR Growth */}
      <ReportCard title="MRR Growth Trend" subtitle="Monthly Recurring Revenue">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={mrrData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Line type="monotone" dataKey="mrr" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} name="MRR" />
          </LineChart>
        </ResponsiveContainer>
      </ReportCard>

      {/* Plan Distribution */}
      <ReportCard title="Plan Distribution" subtitle="Tenants per subscription plan">
        <div className="flex items-center gap-4">
          <ResponsiveContainer width={150} height={150}>
            <PieChart>
              <Pie data={planDistribution} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value">
                {planDistribution.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-2.5">
            {planDistribution.map(d => (
              <div key={d.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  <span className="text-xs text-muted-foreground">{d.name}</span>
                </div>
                <span className="text-sm font-bold">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </ReportCard>
    </div>

    {/* Key Billing Metrics */}
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: 'ARPU', value: '₹4,800', sub: 'Per active tenant' },
        { label: 'Grace Period', value: '4 tenants', sub: '₹2.4L at risk' },
        { label: 'Suspended', value: '2 accounts', sub: 'Non-payment' },
        { label: 'Over-usage', value: '6 tenants', sub: '18 excess users' },
      ].map(m => (
        <div key={m.label} className="p-3 rounded-lg border bg-card text-center">
          <div className="text-base font-bold">{m.value}</div>
          <div className="text-[10px] font-semibold text-muted-foreground">{m.label}</div>
          <div className="text-[10px] text-muted-foreground">{m.sub}</div>
        </div>
      ))}
    </div>

    {/* Invoice Report */}
    <ReportCard title="Invoice Status Report" subtitle="Recent tenant invoices">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Tenant</TableHead>
              <TableHead className="text-xs text-right">Amount</TableHead>
              <TableHead className="text-xs">Invoice Date</TableHead>
              <TableHead className="text-xs">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map(inv => (
              <TableRow key={inv.tenant}>
                <TableCell className="text-xs font-medium">{inv.tenant}</TableCell>
                <TableCell className="text-xs text-right">{fmt(inv.amount)}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{inv.date}</TableCell>
                <TableCell>
                  <Badge variant={inv.status === 'Paid' ? 'default' : inv.status === 'Overdue' ? 'destructive' : 'secondary'} className="text-[10px]">
                    {inv.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>
  </div>
);

export default BillingReports;
