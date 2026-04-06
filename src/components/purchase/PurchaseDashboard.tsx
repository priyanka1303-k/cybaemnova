import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ShoppingCart, FileText, Truck, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, Package, DollarSign, BarChart3, Wallet, Box, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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
  const activePOs = orders.filter(o => !['delivered', 'cancelled', 'closed'].includes(o.status)).length;

  const budgetTotals = useMemo(() => ({
    total: budgets.reduce((s, b) => s + Number(b.total_budget), 0),
    used: budgets.reduce((s, b) => s + Number(b.used_amount), 0),
    remaining: budgets.reduce((s, b) => s + Number(b.remaining_amount), 0),
    exceeded: budgets.filter(b => Number(b.remaining_amount) < 0).length,
  }), [budgets]);

  const inventoryStats = useMemo(() => ({
    total: inventory.length,
    inStock: inventory.filter(i => i.status === 'in_stock').length,
    assigned: inventory.filter(i => i.status === 'assigned').length,
    totalValue: inventory.reduce((s, i) => s + Number(i.total_value || 0), 0),
  }), [inventory]);

  const kpiCards = [
    { label: 'Purchase Requests', value: requests.length, subLabel: `${pending} pending`, icon: FileText, gradient: 'from-blue-500/15 to-blue-600/5', iconBg: 'bg-blue-500/10', iconColor: 'text-blue-600', trend: pending > 0 ? 'warning' : 'neutral' },
    { label: 'Active POs', value: activePOs, subLabel: `₹${totalPOValue.toLocaleString()} total`, icon: ShoppingCart, gradient: 'from-violet-500/15 to-violet-600/5', iconBg: 'bg-violet-500/10', iconColor: 'text-violet-600', trend: 'neutral' },
    { label: 'GRNs Received', value: grns.length, subLabel: `${grns.filter(g => g.status === 'verified').length} verified`, icon: Package, gradient: 'from-emerald-500/15 to-emerald-600/5', iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-600', trend: 'up' },
    { label: 'Total Paid', value: `₹${totalPaid.toLocaleString()}`, subLabel: `₹${totalOutstanding.toLocaleString()} outstanding`, icon: DollarSign, gradient: 'from-green-500/15 to-green-600/5', iconBg: 'bg-green-500/10', iconColor: 'text-green-600', trend: totalOutstanding > 0 ? 'warning' : 'up' },
    { label: 'Overdue', value: overduePayments, subLabel: 'payments overdue', icon: AlertTriangle, gradient: 'from-red-500/15 to-red-600/5', iconBg: 'bg-red-500/10', iconColor: 'text-red-600', trend: overduePayments > 0 ? 'down' : 'up' },
    { label: 'Active Vendors', value: vendors.filter(v => v.is_active).length, subLabel: `of ${vendors.length} total`, icon: Users, gradient: 'from-amber-500/15 to-amber-600/5', iconBg: 'bg-amber-500/10', iconColor: 'text-amber-600', trend: 'neutral' },
  ];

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

  const vendorSpend = useMemo(() => {
    const map: Record<string, { name: string; amount: number }> = {};
    payments.forEach(p => {
      const name = p.vendor?.vendor_name || 'Unknown';
      if (!map[p.vendor_id]) map[p.vendor_id] = { name, amount: 0 };
      map[p.vendor_id].amount += Number(p.paid_amount || 0);
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [payments]);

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

  const statusPieData = useMemo(() => {
    const map: Record<string, number> = {};
    orders.forEach(o => { map[o.status] = (map[o.status] || 0) + 1; });
    return Object.entries(map).map(([status, count]) => ({ name: status, value: count }));
  }, [orders]);

  const PIE_COLORS = ['hsl(var(--primary))', 'hsl(var(--muted-foreground))', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

  const inventoryByStatus = useMemo(() => {
    const map: Record<string, number> = {};
    inventory.forEach(i => { map[i.status] = (map[i.status] || 0) + 1; });
    return Object.entries(map).map(([status, count]) => ({ status, count, label: INVENTORY_STATUS_LABELS[status] || status }));
  }, [inventory]);

  return (
    <div className="space-y-6 mt-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map(kpi => (
          <Card key={kpi.label} className="group relative overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-300">
            <div className={`absolute inset-0 bg-gradient-to-br ${kpi.gradient} opacity-60`} />
            <CardContent className="relative p-4">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-xl ${kpi.iconBg} shadow-sm`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.iconColor}`} />
                </div>
                {kpi.trend === 'up' && <ArrowUpRight className="w-4 h-4 text-green-500" />}
                {kpi.trend === 'down' && <ArrowDownRight className="w-4 h-4 text-red-500" />}
                {kpi.trend === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
              </div>
              <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5">{kpi.label}</p>
              <p className="text-[9px] text-muted-foreground/70 mt-0.5">{kpi.subLabel}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Budget + PO Status Distribution */}
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10"><Wallet className="w-3.5 h-3.5 text-primary" /></div>
              Budget Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] text-muted-foreground font-medium">Total Budget</p>
                <p className="text-lg font-bold mt-0.5">₹{budgetTotals.total.toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] text-muted-foreground font-medium">Utilized</p>
                <p className="text-lg font-bold mt-0.5">₹{budgetTotals.used.toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <p className="text-[10px] text-muted-foreground font-medium">Remaining</p>
                <p className={cn("text-lg font-bold mt-0.5", budgetTotals.remaining < 0 && "text-destructive")}>₹{budgetTotals.remaining.toLocaleString()}</p>
              </div>
            </div>
            {budgetTotals.total > 0 && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Utilization</span>
                  <span className="font-semibold">{Math.round((budgetTotals.used / budgetTotals.total) * 100)}%</span>
                </div>
                <Progress value={(budgetTotals.used / budgetTotals.total) * 100} className="h-2.5 rounded-full" />
              </div>
            )}
            {budgetTotals.exceeded > 0 && (
              <div className="p-2.5 rounded-xl bg-destructive/8 border border-destructive/15 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <span className="text-xs text-destructive font-medium">{budgetTotals.exceeded} department(s) exceeded budget</span>
              </div>
            )}
            <div className="space-y-2">
              {deptBreakdown.slice(0, 4).map(([dept, data]) => {
                const pct = data.budget > 0 ? (data.spend / data.budget) * 100 : 0;
                return (
                  <div key={dept} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-medium">{dept}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={Math.min(pct, 100)} className={cn("flex-1 h-1.5", pct > 100 && "[&>div]:bg-destructive")} />
                        <span className="text-[10px] tabular-nums font-medium">{Math.round(pct)}%</span>
                      </div>
                    </div>
                    <div className="text-right ml-3">
                      <p className="text-[10px] tabular-nums font-semibold">₹{data.spend.toLocaleString()}</p>
                      <p className="text-[9px] text-muted-foreground">of ₹{data.budget.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-violet-500/10"><BarChart3 className="w-3.5 h-3.5 text-violet-600" /></div>
              PO Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statusPieData.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={180}>
                  <PieChart>
                    <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value" strokeWidth={0}>
                      {statusPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => [v, 'Orders']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {statusPieData.map((entry, i) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-xs capitalize flex-1">{entry.name.replace(/_/g, ' ')}</span>
                      <Badge variant="outline" className="text-[10px] tabular-nums">{entry.value}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No purchase orders yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10"><TrendingUp className="w-3.5 h-3.5 text-emerald-600" /></div>
              Monthly Spend Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlySpend.some(m => m.amount > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlySpend}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: number) => [`₹${v.toLocaleString()}`, 'Spend']} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No payment data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10"><Users className="w-3.5 h-3.5 text-amber-600" /></div>
              Top Vendors by Spend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {vendorSpend.length > 0 ? (
              <div className="space-y-3">
                {vendorSpend.map((v, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-primary">{i + 1}</span>
                      </div>
                      <span className="text-xs font-medium truncate max-w-[140px]">{v.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Progress value={(v.amount / Math.max(vendorSpend[0]?.amount || 1, 1)) * 100} className="w-20 h-1.5" />
                      <span className="text-xs tabular-nums font-semibold min-w-[70px] text-right">₹{v.amount.toLocaleString()}</span>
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

      {/* Bottom Row */}
      <div className="grid md:grid-cols-3 gap-5">
        {/* Task Overview */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10"><Clock className="w-3.5 h-3.5 text-blue-600" /></div>
              Task Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total', value: taskStats.total, cls: '' },
                { label: 'In Progress', value: taskStats.inProgress, cls: 'text-blue-600' },
                { label: 'Completed', value: taskStats.completed, cls: 'text-green-600' },
                { label: 'SLA Breached', value: taskStats.overdue, cls: 'text-destructive' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-xl bg-muted/30 text-center">
                  <p className={cn("text-xl font-bold", item.cls)}>{item.value}</p>
                  <p className="text-[10px] text-muted-foreground font-medium">{item.label}</p>
                </div>
              ))}
            </div>
            {taskStats.total > 0 && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Completion Rate</span>
                  <span className="font-semibold">{Math.round((taskStats.completed / taskStats.total) * 100)}%</span>
                </div>
                <Progress value={(taskStats.completed / taskStats.total) * 100} className="h-2" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Request Status */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10"><FileText className="w-3.5 h-3.5 text-primary" /></div>
              Requests by Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(PR_STATUS_LABELS).map(([key, label]) => {
              const count = requests.filter(r => r.status === key).length;
              if (count === 0) return null;
              return (
                <div key={key} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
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

        {/* Key Metrics */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10"><TrendingUp className="w-3.5 h-3.5 text-emerald-600" /></div>
              Key Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { label: 'Avg Processing Time', value: `${avgProcessingHours}h`, cls: '' },
              { label: 'Overdue Payments', value: overduePayments, cls: overduePayments > 0 ? 'text-destructive' : '' },
              { label: 'Budget Remaining', value: `₹${budgetTotals.remaining.toLocaleString()}`, cls: budgetTotals.remaining < 0 ? 'text-destructive' : '' },
              { label: 'Inventory Value', value: `₹${inventoryStats.totalValue.toLocaleString()}`, cls: '' },
              { label: 'Items In Stock', value: inventoryStats.inStock, cls: '' },
            ].map(metric => (
              <div key={metric.label} className="flex justify-between items-center p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                <span className="text-xs text-muted-foreground">{metric.label}</span>
                <span className={cn("text-sm font-bold tabular-nums", metric.cls)}>{metric.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PurchaseDashboard;
