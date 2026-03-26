import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ShoppingCart, FileText, Truck, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, Package, DollarSign, BarChart3 } from 'lucide-react';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_STATUS_COLORS } from '@/hooks/usePurchaseRequests';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseActivities } from '@/hooks/usePurchaseActivities';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { usePurchasePayments, PAYMENT_STATUS_COLORS, PAYMENT_STATUS_LABELS } from '@/hooks/usePurchasePayments';
import { differenceInHours, isPast, subMonths, format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const CHART_COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

const PurchaseDashboard: React.FC = () => {
  const { requests } = usePurchaseRequests();
  const { orders } = usePurchaseOrders();
  const { vendors } = useVendors();
  const { activities } = usePurchaseActivities();
  const { grns } = useGoodsReceived();
  const { payments } = usePurchasePayments();

  const pending = requests.filter(r => ['requested', 'under_review'].includes(r.status)).length;
  const approved = requests.filter(r => r.status === 'approved').length;
  const totalPOValue = orders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
  const totalBudget = requests.reduce((s, r) => s + Number(r.estimated_budget || 0), 0);
  const totalPaid = payments.reduce((s, p) => s + Number(p.paid_amount || 0), 0);
  const totalOutstanding = payments.reduce((s, p) => s + Number(p.balance_amount || 0), 0);
  const overduePayments = payments.filter(p => p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled').length;

  const stats = [
    { label: 'Purchase Requests', value: requests.length, icon: FileText, color: 'text-primary' },
    { label: 'Pending Approval', value: pending, icon: Clock, color: 'text-amber-500' },
    { label: 'Active POs', value: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, icon: ShoppingCart, color: 'text-blue-500' },
    { label: 'PO Value', value: `₹${totalPOValue.toLocaleString()}`, icon: TrendingUp, color: 'text-purple-500' },
    { label: 'GRNs Received', value: grns.length, icon: Package, color: 'text-teal-500' },
    { label: 'Total Paid', value: `₹${totalPaid.toLocaleString()}`, icon: DollarSign, color: 'text-green-500' },
    { label: 'Outstanding', value: `₹${totalOutstanding.toLocaleString()}`, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Active Vendors', value: vendors.filter(v => v.is_active).length, icon: Users, color: 'text-primary' },
  ];

  // Monthly spend trend (last 6 months)
  const monthlySpend = useMemo(() => {
    const months: { month: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      const monthKey = format(startOfMonth(date), 'yyyy-MM');
      const label = format(date, 'MMM yy');
      const amount = payments
        .filter(p => p.payment_date && format(new Date(p.payment_date), 'yyyy-MM') === monthKey)
        .reduce((s, p) => s + Number(p.paid_amount || 0), 0);
      months.push({ month: label, amount });
    }
    return months;
  }, [payments]);

  // Vendor spend breakdown (top 5)
  const vendorSpend = useMemo(() => {
    const map: Record<string, { name: string; amount: number }> = {};
    payments.forEach(p => {
      const name = p.vendor?.vendor_name || 'Unknown';
      if (!map[p.vendor_id]) map[p.vendor_id] = { name, amount: 0 };
      map[p.vendor_id].amount += Number(p.paid_amount || 0);
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [payments]);

  // Payment status distribution
  const paymentDist = useMemo(() => {
    const map: Record<string, number> = {};
    payments.forEach(p => {
      const st = p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled' ? 'overdue' : p.status;
      map[st] = (map[st] || 0) + 1;
    });
    return Object.entries(map).map(([status, count]) => ({ status, count, label: PAYMENT_STATUS_LABELS[status] || status }));
  }, [payments]);

  // Department breakdown
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { count: number; budget: number }> = {};
    requests.forEach(r => {
      const dept = r.department || 'Other';
      if (!map[dept]) map[dept] = { count: 0, budget: 0 };
      map[dept].count += 1;
      map[dept].budget += Number(r.estimated_budget || 0);
    });
    return Object.entries(map).sort((a, b) => b[1].budget - a[1].budget);
  }, [requests]);

  // Processing time
  const avgProcessingHours = useMemo(() => {
    const completed = requests.filter(r => ['approved', 'delivered', 'closed'].includes(r.status) && r.approved_at);
    if (completed.length === 0) return 0;
    const total = completed.reduce((s, r) => s + differenceInHours(new Date(r.approved_at!), new Date(r.created_at)), 0);
    return Math.round(total / completed.length);
  }, [requests]);

  // Task SLA
  const taskStats = useMemo(() => {
    const total = activities.length;
    const completed = activities.filter(a => a.status === 'completed').length;
    const overdue = activities.filter(a => {
      if (a.status === 'completed') return a.sla_breached;
      if (!a.created_at || !a.sla_hours) return false;
      return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
    }).length;
    return { total, completed, overdue };
  }, [activities]);

  const maxDeptBudget = deptBreakdown.length > 0 ? Math.max(...deptBreakdown.map(([, d]) => d.budget), 1) : 1;

  return (
    <div className="space-y-6 mt-4">
      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
                <span className="text-[10px] text-muted-foreground truncate">{s.label}</span>
              </div>
              <p className="text-lg font-bold truncate">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border/50"><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Budget Requested</p>
          <p className="text-lg font-bold">₹{totalBudget.toLocaleString()}</p>
        </CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Avg Processing Time</p>
          <p className="text-lg font-bold">{avgProcessingHours}h</p>
        </CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Overdue Payments</p>
          <p className="text-lg font-bold text-destructive">{overduePayments}</p>
        </CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Task SLA Breaches</p>
          <p className="text-lg font-bold text-destructive">{taskStats.overdue}</p>
        </CardContent></Card>
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Monthly Spend Trend */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Monthly Spend Trend</CardTitle></CardHeader>
          <CardContent>
            {monthlySpend.some(m => m.amount > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlySpend}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => [`₹${v.toLocaleString()}`, 'Spend']} />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No payment data yet</p>
            )}
          </CardContent>
        </Card>

        {/* Vendor Spend Distribution */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="w-4 h-4" />Top Vendors by Spend</CardTitle></CardHeader>
          <CardContent>
            {vendorSpend.length > 0 ? (
              <div className="space-y-3">
                {vendorSpend.map((v, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                    <span className="text-xs font-medium truncate flex-1">{v.name}</span>
                    <div className="flex items-center gap-2">
                      <Progress value={(v.amount / Math.max(vendorSpend[0]?.amount || 1, 1)) * 100} className="w-20 h-1.5" />
                      <span className="text-xs tabular-nums font-medium min-w-[70px] text-right">₹{v.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No spend data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Status Breakdown */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" />Requests by Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(PR_STATUS_LABELS).map(([key, label]) => {
              const count = requests.filter(r => r.status === key).length;
              if (count === 0) return null;
              return (
                <div key={key} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                  <Badge className={cn('text-[10px]', PR_STATUS_COLORS[key])}>{label}</Badge>
                  <div className="flex items-center gap-2">
                    <Progress value={(count / Math.max(requests.length, 1)) * 100} className="w-16 h-1.5" />
                    <Badge variant="outline" className="text-[10px] tabular-nums">{count}</Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Department Spend */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><ShoppingCart className="w-4 h-4" />Spend by Department</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {deptBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">No data yet</p>
            ) : deptBreakdown.map(([dept, data]) => (
              <div key={dept} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <div>
                  <span className="text-xs font-medium">{dept}</span>
                  <span className="text-[10px] text-muted-foreground ml-2">{data.count} reqs</span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={(data.budget / maxDeptBudget) * 100} className="w-16 h-1.5" />
                  <span className="text-[10px] tabular-nums font-medium">₹{data.budget.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Requests</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {requests.slice(0, 6).length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests yet</p>
            ) : requests.slice(0, 6).map(r => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate">{r.item_name}</p>
                  <p className="text-[10px] text-muted-foreground">Qty: {r.quantity} • ₹{Number(r.estimated_budget).toLocaleString()}</p>
                </div>
                <Badge className={cn('text-[10px] ml-2 shrink-0', PR_STATUS_COLORS[r.status])}>
                  {PR_STATUS_LABELS[r.status] || r.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PurchaseDashboard;
