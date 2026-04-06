import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePurchaseOrders, PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import { TEMPLATE_TYPE_LABELS } from '@/hooks/usePOTemplates';
import { format } from 'date-fns';
import AddPurchaseOrderDialog from './AddPurchaseOrderDialog';
import PurchaseOrderDetailDialog from './PurchaseOrderDetailDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const EXTENDED_STATUSES: Record<string, string> = {
  ...PO_STATUS_LABELS,
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed',
};

const statusColor = (s: string): 'default' | 'destructive' | 'secondary' => {
  if (['approved', 'delivered', 'closed'].includes(s)) return 'default';
  if (['rejected', 'cancelled'].includes(s)) return 'destructive';
  return 'secondary';
};

const PurchaseOrdersTab: React.FC = () => {
  const { orders, isLoading } = usePurchaseOrders();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPO, setSelectedPO] = useState<any>(null);

  const filtered = orders.filter(o => {
    if (search && !(o as any).vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-4 mt-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total POs', value: orders.length, color: 'text-foreground' },
          { label: 'Pending Approval', value: statusCounts['pending_approval'] || 0, color: 'text-warning' },
          { label: 'Approved', value: statusCounts['approved'] || 0, color: 'text-primary' },
          { label: 'Delivered', value: statusCounts['delivered'] || 0, color: 'text-success' },
          { label: 'Total Value', value: `₹${orders.reduce((s, o) => s + Number(o.grand_total), 0).toLocaleString('en-IN')}`, color: 'text-primary' },
        ].map(c => (
          <Card key={c.label}>
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{c.label}</p>
              <p className={`text-lg font-bold ${c.color}`}>{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by vendor..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(EXTENDED_STATUSES).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setShowAdd(true)} size="sm"><Plus className="w-4 h-4 mr-1" />New PO</Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">PO #</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Template</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Delivery Date</TableHead>
                <TableHead>Created By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No purchase orders found</TableCell></TableRow>
              ) : filtered.map(o => (
                <TableRow key={o.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedPO(o)}>
                  <TableCell className="font-mono text-xs">PO-{o.po_number}</TableCell>
                  <TableCell className="font-medium text-sm">{(o as any).vendor?.vendor_name || '—'}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[9px]">{TEMPLATE_TYPE_LABELS[(o as any).template_type || 'standard'] || 'Standard'}</Badge></TableCell>
                  <TableCell className="text-right font-medium">₹{Number(o.grand_total).toLocaleString('en-IN')}</TableCell>
                  <TableCell>
                    <Badge variant={statusColor(o.status)} className="text-[10px]">
                      {EXTENDED_STATUSES[o.status] || o.status}
                    </Badge>
                  </TableCell>
                  <TableCell><Badge variant={o.payment_status === 'paid' ? 'default' : 'outline'} className="text-[10px] capitalize">{o.payment_status}</Badge></TableCell>
                  <TableCell className="text-xs">{o.delivery_date ? format(new Date(o.delivery_date), 'dd MMM yyyy') : '—'}</TableCell>
                  <TableCell className="text-sm">{(o as any).creator?.full_name || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddPurchaseOrderDialog open={showAdd} onOpenChange={setShowAdd} />
      <PurchaseOrderDetailDialog open={!!selectedPO} onOpenChange={(open) => { if (!open) setSelectedPO(null); }} order={selectedPO} />
    </div>
  );
};

export default PurchaseOrdersTab;
