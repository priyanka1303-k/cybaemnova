import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGstInvoices } from '@/hooks/useGstInvoices';
import { useSalesOrders } from '@/hooks/useSalesOrders';
import { Receipt, ShoppingCart, AlertTriangle, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format, startOfMonth } from 'date-fns';

const fmt = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function FinanceDashboard() {
  const { data: invoices = [] } = useGstInvoices();
  const { data: orders = [] } = useSalesOrders();

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const pending = invoices.filter(i => ['sent', 'partial', 'overdue'].includes(i.status)).reduce((s, i) => s + Number(i.amount_due || 0), 0);
  const overdue = invoices.filter(i => i.status === 'overdue' || (i.due_date && new Date(i.due_date) < new Date() && i.amount_due > 0));
  const overdueAmt = overdue.reduce((s, i) => s + Number(i.amount_due || 0), 0);
  const monthStart = startOfMonth(new Date());
  const thisMonth = invoices.filter(i => new Date(i.invoice_date) >= monthStart);
  const monthlyRevenue = thisMonth.reduce((s, i) => s + Number(i.total_amount || 0), 0);

  // Last 6 months bar
  const buckets: Record<string, number> = {};
  invoices.forEach(i => {
    const k = format(new Date(i.invoice_date), 'MMM yy');
    buckets[k] = (buckets[k] || 0) + Number(i.total_amount || 0);
  });
  const chartData = Object.entries(buckets).slice(-6).map(([k, v]) => ({ month: k, revenue: v }));

  const stats = [
    { label: 'Revenue (Paid)', value: fmt(totalRevenue), icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Revenue This Month', value: fmt(monthlyRevenue), icon: TrendingUp, color: 'text-primary' },
    { label: 'Pending Amount', value: fmt(pending), icon: Clock, color: 'text-amber-600' },
    { label: 'Overdue Amount', value: fmt(overdueAmt), icon: AlertTriangle, color: 'text-red-600' },
    { label: 'Active Sales Orders', value: orders.filter(o => ['approved', 'processing'].includes(o.status)).length, icon: ShoppingCart, color: 'text-indigo-600' },
    { label: 'Total Invoices', value: invoices.length, icon: Receipt, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-bold mt-1">{s.value}</p>
              </div>
              <s.icon className={`h-8 w-8 ${s.color}`} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Revenue Trend</CardTitle></CardHeader>
        <CardContent style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Recent Invoices</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invoices.slice(0, 5).map(i => (
                <div key={i.id} className="flex justify-between items-center p-2 rounded hover:bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{i.invoice_number}</p>
                    <p className="text-xs text-muted-foreground">{i.business_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{fmt(i.total_amount)}</p>
                    <p className="text-xs capitalize text-muted-foreground">{i.status}</p>
                  </div>
                </div>
              ))}
              {invoices.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No invoices yet</p>}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Overdue Invoices</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {overdue.slice(0, 5).map(i => (
                <div key={i.id} className="flex justify-between items-center p-2 rounded hover:bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{i.invoice_number}</p>
                    <p className="text-xs text-red-600">Due: {i.due_date && format(new Date(i.due_date), 'dd MMM')}</p>
                  </div>
                  <p className="font-semibold text-sm text-red-600">{fmt(i.amount_due)}</p>
                </div>
              ))}
              {overdue.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No overdue invoices</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
