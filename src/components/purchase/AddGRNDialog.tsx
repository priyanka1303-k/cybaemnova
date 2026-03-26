import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const AddGRNDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createGRN } = useGoodsReceived();
  const { vendors } = useVendors();
  const { orders } = usePurchaseOrders();
  const [form, setForm] = useState({
    vendor_id: '',
    purchase_order_id: '',
    total_ordered_qty: '',
    total_received_qty: '',
    total_rejected_qty: '0',
    quality_status: 'pending',
    inspection_notes: '',
    notes: '',
  });

  const handleSubmit = () => {
    if (!form.vendor_id) return;
    createGRN.mutate({
      vendor_id: form.vendor_id,
      purchase_order_id: form.purchase_order_id || null,
      total_ordered_qty: Number(form.total_ordered_qty) || 0,
      total_received_qty: Number(form.total_received_qty) || 0,
      total_rejected_qty: Number(form.total_rejected_qty) || 0,
      quality_status: form.quality_status,
      inspection_notes: form.inspection_notes || null,
      notes: form.notes || null,
      status: 'submitted',
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setForm({ vendor_id: '', purchase_order_id: '', total_ordered_qty: '', total_received_qty: '', total_rejected_qty: '0', quality_status: 'pending', inspection_notes: '', notes: '' });
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Record Goods Received</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Vendor *</Label>
            <Select value={form.vendor_id} onValueChange={v => setForm(p => ({ ...p, vendor_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
              <SelectContent>{vendors.filter(v => v.is_active).map(v => (
                <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Purchase Order</Label>
            <Select value={form.purchase_order_id} onValueChange={v => setForm(p => ({ ...p, purchase_order_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Link to PO (optional)" /></SelectTrigger>
              <SelectContent>{orders.map(o => (
                <SelectItem key={o.id} value={o.id}>PO-{o.po_number} — {o.vendor?.vendor_name}</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Ordered Qty</Label>
              <Input type="number" value={form.total_ordered_qty} onChange={e => setForm(p => ({ ...p, total_ordered_qty: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label>Received Qty</Label>
              <Input type="number" value={form.total_received_qty} onChange={e => setForm(p => ({ ...p, total_received_qty: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label>Rejected Qty</Label>
              <Input type="number" value={form.total_rejected_qty} onChange={e => setForm(p => ({ ...p, total_rejected_qty: e.target.value }))} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Quality Status</Label>
            <Select value={form.quality_status} onValueChange={v => setForm(p => ({ ...p, quality_status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="partial">Partial Accept</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Inspection Notes</Label>
            <Textarea value={form.inspection_notes} onChange={e => setForm(p => ({ ...p, inspection_notes: e.target.value }))} rows={2} />
          </div>
          <div className="grid gap-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!form.vendor_id || createGRN.isPending}>
            {createGRN.isPending ? 'Saving...' : 'Record GRN'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddGRNDialog;
