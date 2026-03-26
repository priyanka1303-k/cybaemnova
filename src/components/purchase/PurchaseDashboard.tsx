import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ShoppingCart, FileText, Truck, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, Package, DollarSign, BarChart3, Wallet, Box } from 'lucide-react';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_STATUS_COLORS } from '@/hooks/usePurchaseRequests';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseActivities } from '@/hooks/usePurchaseActivities';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { usePurchasePayments } from '@/hooks/usePurchasePayments';
import { useDepartmentBudgets } from '@/hooks/useDepartmentBudgets';
import { useProcurementInventory, INVENTORY_STATUS_LABELS, INVENTORY_STATUS_COLORS } from '@/hooks/useProcurementInventory';
import { differenceInHours, isPast, subMonths, format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const PurchaseDashboard: React.FC = () => {
  const { requests } = usePurchaseRequests();
  const { orders } = usePurchaseOrders();
  const { vendors } = useVendors();
  const { activities } = usePurchaseActivities();
  const { grns } = useGoodsReceived();
  const { payments } = usePurchasePayments();
  const { budgets } = useDepartmentBudgets();
  const { inventory } = useProcurementInventory();

  const pending = requests.filter(r => ['requested', 'under_review'].includes(r.status)).length;
  const totalPOValue = orders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
  const totalPaid = payments.reduce((s, p) => s + Number(p.paid_amount || 0), 0);
  const totalOutstanding = payments.reduce((s, p) => s + Number(p.balance_amount || 0), 0);
  const overduePayments = payments.filter(p => p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled').length;

  // Budget totals
  const budgetTotals = useMemo(() => ({
    total: budgets.reduce((s, b) => s + Number(b.total_budget), 0),
    used: budgets.reduce((s, b) => s + Number(b.used_amount), 0),
    remaining: budgets.reduce((s, b) => s + Number(b.remaining_amount), 0),
    exceeded: budgets.filter(b => Number(b.remaining_amount) < 0).length,
  }), [budgets]);

  // Inventory totals
  const inventoryStats = useMemo(() => ({
    total: inventory.length,
    inStock: inventory.filter(i => i.status === 'in_stock').length,
    assigned: inventory.filter(i => i.status === 'assigned').length,
    totalValue: inventory.reduce((s, i) => s + Number(i.total_value || 0), 0),
  }), [inventory]);

  const stats = [
    { label: 'Purchase Requests', value: requests.length, icon: FileText, color: 'text-primary' },
    { label: 'Pending Approval', value: pending, icon: Clock, color: 'text-amber-500' },
    { label: 'Active POs', value: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, icon: ShoppingCart, color: 'text-blue-500' },
    { label: 'PO Value', value: `₹${totalPOValue.toLocaleString()}`, icon: TrendingUp, color: 'text-purple-500' },
    { label: 'GRNs', value: grns.length, icon: Package, color: 'text-teal-500' },
    { label: 'Total Paid', value: `₹${totalPaid.toLocaleString()}`, icon: DollarSign, color: 'text-green-500' },
    { label: 'Outstanding', value: `₹${totalOutstanding.toLocaleString()}`, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Vendors', value: vendors.filter(v => v.is_active).length, icon: Users, color: 'text-primary' },
  ];

  // Monthly spend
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

  // Vendor spend (top 5)
  const vendorSpend = useMemo(() => {
    const map: Record<string, { name: string; amount: number }> = {};
    payments.forEach(p => {
      const name = p.vendor?.vendor_name || 'Unknown';
      if (!map[p.vendor_id]) map[p.vendor_id] = { name, amount: 0 };
      map[p.vendor_id].amount += Number(p.paid_amount || 0);
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [payments]);

  // Department breakdown
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { count: number; spend: number; budget: number }> = {};
    requests.forEach(r => {
      const dept = r.department || 'Other';
      if (!map[dept]) map[dept] = { count: 0, spend: 0, budget: 0 };
      map[dept].count += 1;
      map[dept].spend += Number(r.estimated_budget || 0);
    });
    budgets.forEach(b => {
      if (!map[b.department]) map[b.department] = { count: 0, spend: 0, budget: 0 };
      map[b.department].budget = Number(b.total_budget);
    });
    return Object.entries(map).sort((a, b) => b[1].spend - a[1].spend);
  }, [requests, budgets]);

  // Task SLA
  const taskStats = useMemo(() => {
    const total = activities.length;
    const completed = activities.filter(a => a.status === 'completed').length;
    const inProgress = activities.filter(a => a.status === 'in_progress').length;
    const overdue = activities.filter(a => {
      if (a.status === 'completed') return a.sla_breached;
      if (!a.created_at || !a.sla_hours) return false;
      return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
    }).length;
    return { total, completed, inProgress, overdue };
  }, [activities]);

  const avgProcessingHours = useMemo(() => {
    const completed = requests.filter(r => ['approved', 'delivered', 'closed'].includes(r.status) && r.approved_at);
    if (completed.length === 0) return 0;
    const total = completed.reduce((s, r) => s + differenceInHours(new Date(r.approved_at!), new Date(r.created_at)), 0);
    return Math.round(total / completed.length);
  }, [requests]);

  // Inventory by status for chart
  const inventoryByStatus = useMemo(() => {
    const map: Record<string, number> = {};
    inventory.forEach(i => { map[i.status] = (map[i.status] || 0) + 1; });
    return Object.entries(map).map(([status, count]) => ({ status, count, label: INVENTORY_STATUS_LABELS[status] || status }));
  }, [inventory]);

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

      {/* Budget vs Spend + Inventory Overview */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Wallet className="w-4 h-4" />Budget vs Spend</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-muted-foreground">Total Budget</p>
                <p className="text-lg font-bold">₹{budgetTotals.total.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Used</p>
                <p className="text-lg font-bold">₹{budgetTotals.used.toLocaleString()}</p>
              </div>
            </div>
            {budgetTotals.total > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Utilization</span>
                  <span className="font-medium">{Math.round((budgetTotals.used / budgetTotals.total) * 100)}%</span>
                </div>
                <Progress value={(budgetTotals.used / budgetTotals.total) * 100} className="h-2" />
              </div>
            )}
            {budgetTotals.exceeded > 0 && (
              <div className="mt-3 p-2 rounded-lg bg-destructive/10 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <span className="text-xs text-destructive font-medium">{budgetTotals.exceeded} department(s) exceeded budget</span>
              </div>
            )}
            <div className="mt-4 space-y-2">
              {deptBreakdown.slice(0, 5).map(([dept, data]) => {
                const pct = data.budget > 0 ? (data.spend / data.budget) * 100 : 0;
                return (
                  <div key={dept} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-medium">{dept}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={Math.min(pct, 100)} className={cn("flex-1 h-1.5", pct > 100 && "[&>div]:bg-destructive")} />
                        <span className="text-[10px] tabular-nums">{Math.round(pct)}%</span>
                      </div>
                    </div>
                    <div className="text-right ml-3">
                      <p className="text-[10px] tabular-nums font-medium">₹{data.spend.toLocaleString()}</p>
                      <p className="text-[9px] text-muted-foreground">of ₹{data.budget.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Box className="w-4 h-4" />Inventory Overview</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-muted-foreground">Total Items</p>
                <p className="text-lg font-bold">{inventoryStats.total}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Value</p>
                <p className="text-lg font-bold">₹{inventoryStats.totalValue.toLocaleString()}</p>
              </div>
            </div>
            <div className="space-y-2">
              {inventoryByStatus.map(({ status, count, label }) => (
                <div key={status} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                  <Badge className={cn('text-[10px]', INVENTORY_STATUS_COLORS[status])}>{label}</Badge>
                  <div className="flex items-center gap-2">
                    <Progress value={(count / Math.max(inventoryStats.total, 1)) * 100} className="w-20 h-1.5" />
                    <Badge variant="outline" className="text-[10px] tabular-nums">{count}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-4">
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

      {/* Task Overview + Status + Summary */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Task Overview */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Clock className="w-4 h-4" />Task Overview</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2 rounded-lg bg-muted/30 text-center">
                <p className="text-lg font-bold">{taskStats.total}</p>
                <p className="text-[10px] text-muted-foreground">Total</p>
              </div>
              <div className="p-2 rounded-lg bg-muted/30 text-center">
                <p className="text-lg font-bold">{taskStats.inProgress}</p>
                <p className="text-[10px] text-muted-foreground">In Progress</p>
              </div>
              <div className="p-2 rounded-lg bg-muted/30 text-center">
                <p className="text-lg font-bold text-green-600 dark:text-green-400">{taskStats.completed}</p>
                <p className="text-[10px] text-muted-foreground">Completed</p>
              </div>
              <div className="p-2 rounded-lg bg-muted/30 text-center">
                <p className="text-lg font-bold text-destructive">{taskStats.overdue}</p>
                <p className="text-[10px] text-muted-foreground">SLA Breached</p>
              </div>
            </div>
            {taskStats.total > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Completion Rate</span>
                  <span className="font-medium">{Math.round((taskStats.completed / taskStats.total) * 100)}%</span>
                </div>
                <Progress value={(taskStats.completed / taskStats.total) * 100} className="h-2" />
              </div>
            )}
          </CardContent>
        </Card>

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

        {/* Summary Metrics */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Key Metrics</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="p-2 rounded-lg bg-muted/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Avg Processing Time</span>
              <span className="text-sm font-bold">{avgProcessingHours}h</span>
            </div>
            <div className="p-2 rounded-lg bg-muted/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Overdue Payments</span>
              <span className="text-sm font-bold text-destructive">{overduePayments}</span>
            </div>
            <div className="p-2 rounded-lg bg-muted/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Budget Remaining</span>
              <span className={cn("text-sm font-bold", budgetTotals.remaining < 0 && "text-destructive")}>₹{budgetTotals.remaining.toLocaleString()}</span>
            </div>
            <div className="p-2 rounded-lg bg-muted/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Inventory Value</span>
              <span className="text-sm font-bold">₹{inventoryStats.totalValue.toLocaleString()}</span>
            </div>
            <div className="p-2 rounded-lg bg-muted/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Items In Stock</span>
              <span className="text-sm font-bold">{inventoryStats.inStock}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PurchaseDashboard;
