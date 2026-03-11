import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ShoppingCart, FileText, Truck, Users, Clock, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_STATUS_COLORS } from '@/hooks/usePurchaseRequests';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseActivities } from '@/hooks/usePurchaseActivities';
import { differenceInHours } from 'date-fns';
import { cn } from '@/lib/utils';

const PurchaseDashboard: React.FC = () => {
  const { requests } = usePurchaseRequests();
  const { orders } = usePurchaseOrders();
  const { vendors } = useVendors();
  const { activities } = usePurchaseActivities();

  const pending = requests.filter(r => ['requested', 'under_review'].includes(r.status)).length;
  const approved = requests.filter(r => r.status === 'approved').length;
  const delivered = requests.filter(r => r.status === 'delivered').length;
  const rejected = requests.filter(r => r.status === 'rejected').length;
  const totalPOValue = orders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
  const totalBudget = requests.reduce((s, r) => s + Number(r.estimated_budget || 0), 0);

  const stats = [
    { label: 'Total Requests', value: requests.length, icon: FileText, color: 'text-blue-500' },
    { label: 'Pending Approval', value: pending, icon: Clock, color: 'text-amber-500' },
    { label: 'Approved', value: approved, icon: CheckCircle, color: 'text-green-500' },
    { label: 'Active POs', value: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, icon: ShoppingCart, color: 'text-primary' },
    { label: 'PO Value', value: `₹${totalPOValue.toLocaleString()}`, icon: Truck, color: 'text-purple-500' },
    { label: 'Active Vendors', value: vendors.filter(v => v.is_active).length, icon: Users, color: 'text-teal-500' },
  ];

  // Department breakdown
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { count: number; budget: number }> = {};
    requests.forEach(r => {
      const dept = r.department || 'Other';
      if (!map[dept]) map[dept] = { count: 0, budget: 0 };
      map[dept].count += 1;
      map[dept].budget += Number(r.estimated_budget || 0);
    });
    return Object.entries(map).sort((a, b) => b[1].count - a[1].count);
  }, [requests]);

  // Requester breakdown
  const requesterBreakdown = useMemo(() => {
    const map: Record<string, { name: string; count: number }> = {};
    requests.forEach(r => {
      const name = (r as any).requester?.full_name || 'Unknown';
      if (!map[r.requested_by]) map[r.requested_by] = { name, count: 0 };
      map[r.requested_by].count += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].count - a[1].count).slice(0, 8);
  }, [requests]);

  // Processing time (avg hours from created to approved/delivered/closed)
  const avgProcessingHours = useMemo(() => {
    const completed = requests.filter(r => ['approved', 'delivered', 'closed'].includes(r.status) && r.approved_at);
    if (completed.length === 0) return 0;
    const total = completed.reduce((s, r) => {
      return s + differenceInHours(new Date(r.approved_at!), new Date(r.created_at));
    }, 0);
    return Math.round(total / completed.length);
  }, [requests]);

  // Task stats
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

  const maxDeptCount = deptBreakdown.length > 0 ? Math.max(...deptBreakdown.map(([,d]) => d.count), 1) : 1;

  return (
    <div className="space-y-6 mt-4">
      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <span className="text-xs text-muted-foreground">{s.label}</span>
              </div>
              <p className="text-xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Budget Requested</p>
            <p className="text-lg font-bold">₹{totalBudget.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Avg Processing Time</p>
            <p className="text-lg font-bold">{avgProcessingHours}h</p>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Rejected</p>
            <p className="text-lg font-bold text-destructive">{rejected}</p>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Task SLA Breaches</p>
            <p className="text-lg font-bold text-destructive">{taskStats.overdue}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Status Breakdown */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" />Requests by Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(PR_STATUS_LABELS).map(([key, label]) => {
              const count = requests.filter(r => r.status === key).length;
              if (count === 0) return null;
              return (
                <div key={key} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Badge className={cn('text-[10px]', PR_STATUS_COLORS[key])}>{label}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={(count / Math.max(requests.length, 1)) * 100} className="w-16 h-1.5" />
                    <Badge variant="outline" className="text-[10px] tabular-nums">{count}</Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Department Breakdown */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><ShoppingCart className="w-4 h-4" />Requests by Department</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {deptBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">No data yet</p>
            ) : deptBreakdown.map(([dept, data]) => (
              <div key={dept} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <div>
                  <span className="text-xs font-medium">{dept}</span>
                  <span className="text-[10px] text-muted-foreground ml-2">₹{data.budget.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={(data.count / maxDeptCount) * 100} className="w-16 h-1.5" />
                  <Badge variant="outline" className="text-[10px] tabular-nums">{data.count}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Requester Breakdown */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="w-4 h-4" />Requests by Requester</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {requesterBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">No data yet</p>
            ) : requesterBreakdown.map(([uid, data]) => (
              <div key={uid} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <span className="text-xs font-medium">{data.name}</span>
                <Badge variant="outline" className="text-[10px] tabular-nums">{data.count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Requests */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Requests</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {requests.slice(0, 5).length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests yet</p>
            ) : requests.slice(0, 5).map(r => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <div>
                  <p className="text-sm font-medium">{r.item_name}</p>
                  <p className="text-xs text-muted-foreground">Qty: {r.quantity} • ₹{Number(r.estimated_budget).toLocaleString()}</p>
                </div>
                <Badge className={cn('text-[10px]', PR_STATUS_COLORS[r.status])}>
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
