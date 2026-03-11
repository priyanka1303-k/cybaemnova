import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart, FileText, Truck, Users, Clock, CheckCircle } from 'lucide-react';
import { usePurchaseRequests, PR_STATUS_LABELS } from '@/hooks/usePurchaseRequests';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useVendors } from '@/hooks/useVendors';
import { Badge } from '@/components/ui/badge';

const PurchaseDashboard: React.FC = () => {
  const { requests } = usePurchaseRequests();
  const { orders } = usePurchaseOrders();
  const { vendors } = useVendors();

  const pending = requests.filter(r => ['requested', 'under_review'].includes(r.status)).length;
  const approved = requests.filter(r => r.status === 'approved').length;
  const delivered = requests.filter(r => r.status === 'delivered').length;
  const totalPOValue = orders.reduce((s, o) => s + Number(o.grand_total || 0), 0);

  const stats = [
    { label: 'Total Requests', value: requests.length, icon: FileText, color: 'text-blue-500' },
    { label: 'Pending Approval', value: pending, icon: Clock, color: 'text-amber-500' },
    { label: 'Approved', value: approved, icon: CheckCircle, color: 'text-green-500' },
    { label: 'Active POs', value: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, icon: ShoppingCart, color: 'text-primary' },
    { label: 'PO Value', value: `₹${totalPOValue.toLocaleString()}`, icon: Truck, color: 'text-purple-500' },
    { label: 'Active Vendors', value: vendors.filter(v => v.is_active).length, icon: Users, color: 'text-teal-500' },
  ];

  const recentRequests = requests.slice(0, 5);

  return (
    <div className="space-y-6 mt-4">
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

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Requests</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {recentRequests.length === 0 && <p className="text-sm text-muted-foreground">No requests yet</p>}
            {recentRequests.map(r => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                <div>
                  <p className="text-sm font-medium">{r.item_name}</p>
                  <p className="text-xs text-muted-foreground">Qty: {r.quantity} • ₹{Number(r.estimated_budget).toLocaleString()}</p>
                </div>
                <Badge variant={r.status === 'approved' ? 'default' : r.status === 'rejected' ? 'destructive' : 'secondary'} className="text-[10px]">
                  {PR_STATUS_LABELS[r.status] || r.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Request by Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(PR_STATUS_LABELS).map(([key, label]) => {
              const count = requests.filter(r => r.status === key).length;
              if (count === 0) return null;
              return (
                <div key={key} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                  <span className="text-sm">{label}</span>
                  <Badge variant="outline">{count}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PurchaseDashboard;
