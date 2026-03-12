import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { usePurchaseOrders, PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import { format } from 'date-fns';
import AddPurchaseOrderDialog from './AddPurchaseOrderDialog';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface SelectedPO {
  id: string;
  po_number: number;
  grand_total: number;
  status: string;
  payment_status: string;
  delivery_date: string | null;
  vendor?: { vendor_name: string } | null;
  creator?: { full_name: string } | null;
}

const PurchaseOrdersTab: React.FC = () => {
  const { orders, isLoading } = usePurchaseOrders();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPO, setSelectedPO] = useState<SelectedPO | null>(null);

  const filtered = orders.filter(o => {
    if (search && !(o as any).vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by vendor..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
        </div>
        <Button onClick={() => setShowAdd(true)} size="sm"><Plus className="w-4 h-4 mr-1" />New PO</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">PO #</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Delivery Date</TableHead>
                <TableHead>Created By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No purchase orders found</TableCell></TableRow>
              ) : filtered.map(o => (
                <TableRow key={o.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedPO(o as any)}>
                  <TableCell className="font-mono text-xs">PO-{o.po_number}</TableCell>
                  <TableCell className="font-medium text-sm">{(o as any).vendor?.vendor_name || '—'}</TableCell>
                  <TableCell className="text-right font-medium">₹{Number(o.grand_total).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={o.status === 'delivered' ? 'default' : o.status === 'cancelled' ? 'destructive' : 'secondary'} className="text-[10px]">{PO_STATUS_LABELS[o.status] || o.status}</Badge></TableCell>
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

      <Dialog open={!!selectedPO} onOpenChange={(open) => { if (!open) setSelectedPO(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>PO-{selectedPO?.po_number} Details</DialogTitle>
          </DialogHeader>
          {selectedPO && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Vendor:</span> <span className="font-medium">{selectedPO.vendor?.vendor_name || '—'}</span></div>
                <div><span className="text-muted-foreground">Total:</span> <span className="font-medium">₹{Number(selectedPO.grand_total).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant="secondary" className="text-[10px] ml-1">{PO_STATUS_LABELS[selectedPO.status] || selectedPO.status}</Badge></div>
                <div><span className="text-muted-foreground">Payment:</span> <Badge variant="outline" className="text-[10px] ml-1 capitalize">{selectedPO.payment_status}</Badge></div>
              </div>
              <AssignedUsersSection entityType="purchase_order" entityId={selectedPO.id} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PurchaseOrdersTab;