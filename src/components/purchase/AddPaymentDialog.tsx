import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePurchasePayments, PAYMENT_METHODS } from '@/hooks/usePurchasePayments';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const AddPaymentDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createPayment } = usePurchasePayments();
  const { vendors } = useVendors();
  const { orders } = usePurchaseOrders();
  const [form, setForm] = useState({
    vendor_id: '',
    purchase_order_id: '',
    invoice_number: '',
    invoice_amount: '',
    paid_amount: '',
    payment_method: 'bank_transfer',
    payment_reference: '',
    due_date: '',
    payment_date: '',
    notes: '',
  });

  const handleSubmit = () => {
    if (!form.vendor_id || !form.invoice_amount) return;
    const invoiceAmt = Number(form.invoice_amount);
    const paidAmt = Number(form.paid_amount) || 0;
    createPayment.mutate({
      vendor_id: form.vendor_id,
      purchase_order_id: form.purchase_order_id || null,
      invoice_number: form.invoice_number || null,
      invoice_amount: invoiceAmt,
      paid_amount: paidAmt,
      payment_method: form.payment_method,
      payment_reference: form.payment_reference || null,
      due_date: form.due_date || null,
      payment_date: form.payment_date || null,
      status: paidAmt >= invoiceAmt ? 'paid' : paidAmt > 0 ? 'partial' : 'pending',
      notes: form.notes || null,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setForm({ vendor_id: '', purchase_order_id: '', invoice_number: '', invoice_amount: '', paid_amount: '', payment_method: 'bank_transfer', payment_reference: '', due_date: '', payment_date: '', notes: '' });
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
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
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Invoice Number</Label>
              <Input value={form.invoice_number} onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} placeholder="INV-001" />
            </div>
            <div className="grid gap-2">
              <Label>Invoice Amount *</Label>
              <Input type="number" value={form.invoice_amount} onChange={e => setForm(p => ({ ...p, invoice_amount: e.target.value }))} placeholder="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Amount Paid</Label>
              <Input type="number" value={form.paid_amount} onChange={e => setForm(p => ({ ...p, paid_amount: e.target.value }))} placeholder="0" />
            </div>
            <div className="grid gap-2">
              <Label>Payment Method</Label>
              <Select value={form.payment_method} onValueChange={v => setForm(p => ({ ...p, payment_method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAYMENT_METHODS.map(m => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Due Date</Label>
              <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label>Payment Date</Label>
              <Input type="date" value={form.payment_date} onChange={e => setForm(p => ({ ...p, payment_date: e.target.value }))} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Payment Reference</Label>
            <Input value={form.payment_reference} onChange={e => setForm(p => ({ ...p, payment_reference: e.target.value }))} placeholder="Transaction ID / Cheque No." />
          </div>
          <div className="grid gap-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!form.vendor_id || !form.invoice_amount || createPayment.isPending}>
            {createPayment.isPending ? 'Saving...' : 'Record Payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddPaymentDialog;
