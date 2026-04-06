import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Link, AlertTriangle } from 'lucide-react';
import { usePurchasePayments, PAYMENT_METHODS } from '@/hooks/usePurchasePayments';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const AddPaymentDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createPayment } = usePurchasePayments();
  const { vendors } = useVendors();
  const { orders } = usePurchaseOrders();
  const { grns } = useGoodsReceived();

  const [form, setForm] = useState({
    vendor_id: '',
    purchase_order_id: '',
    grn_id: '',
    invoice_number: '',
    invoice_amount: '',
    paid_amount: '',
    payment_method: 'bank_transfer',
    payment_reference: '',
    due_date: '',
    payment_date: '',
    invoice_date: '',
    notes: '',
  });

  // Filter GRNs based on selected PO
  const filteredGRNs = form.purchase_order_id
    ? grns.filter(g => g.purchase_order_id === form.purchase_order_id)
    : grns;

  const handlePOSelect = (poId: string) => {
    const po = orders.find(o => o.id === poId);
    setForm(prev => ({
      ...prev,
      purchase_order_id: poId,
      vendor_id: po?.vendor_id || prev.vendor_id,
      invoice_amount: po ? String(po.grand_total) : prev.invoice_amount,
    }));
  };

  const handleGRNSelect = (grnId: string) => {
    const grn = grns.find(g => g.id === grnId);
    setForm(prev => ({
      ...prev,
      grn_id: grnId,
      vendor_id: grn?.vendor_id || prev.vendor_id,
      purchase_order_id: grn?.purchase_order_id || prev.purchase_order_id,
    }));
  };

  const selectedPO = orders.find(o => o.id === form.purchase_order_id);

  // 3-way matching validation
  const invoiceAmt = Number(form.invoice_amount) || 0;
  const poTotal = selectedPO ? Number(selectedPO.grand_total) : 0;
  const hasMismatch = selectedPO && Math.abs(invoiceAmt - poTotal) > 1;

  const handleSubmit = () => {
    if (!form.vendor_id || !form.invoice_amount) return;
    const paidAmt = Number(form.paid_amount) || 0;
    createPayment.mutate({
      vendor_id: form.vendor_id,
      purchase_order_id: form.purchase_order_id || null,
      grn_id: form.grn_id || null,
      invoice_number: form.invoice_number || null,
      invoice_date: form.invoice_date || null,
      invoice_amount: invoiceAmt,
      paid_amount: paidAmt,
      balance_amount: invoiceAmt - paidAmt,
      payment_method: form.payment_method,
      payment_reference: form.payment_reference || null,
      due_date: form.due_date || null,
      payment_date: form.payment_date || null,
      status: paidAmt >= invoiceAmt ? 'paid' : paidAmt > 0 ? 'partial' : 'pending',
      notes: form.notes || null,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setForm({ vendor_id: '', purchase_order_id: '', grn_id: '', invoice_number: '', invoice_amount: '', paid_amount: '', payment_method: 'bank_transfer', payment_reference: '', due_date: '', payment_date: '', invoice_date: '', notes: '' });
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Record Payment
          </DialogTitle>
          <DialogDescription>Link to PO and GRN for full traceability</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          {/* Link to PO */}
          <div className="grid gap-2">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Link className="w-3 h-3" />Link to Purchase Order
            </Label>
            <Select value={form.purchase_order_id} onValueChange={handlePOSelect}>
              <SelectTrigger><SelectValue placeholder="Select PO (optional)" /></SelectTrigger>
              <SelectContent>{orders.map(o => (
                <SelectItem key={o.id} value={o.id}>PO-{o.po_number} — {o.vendor?.vendor_name} (₹{Number(o.grand_total).toLocaleString('en-IN')})</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>

          {/* Link to GRN */}
          <div className="grid gap-2">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Link className="w-3 h-3" />Link to GRN
            </Label>
            <Select value={form.grn_id} onValueChange={handleGRNSelect}>
              <SelectTrigger><SelectValue placeholder="Select GRN (optional)" /></SelectTrigger>
              <SelectContent>{filteredGRNs.map(g => (
                <SelectItem key={g.id} value={g.id}>GRN-{g.grn_number} — {g.vendor?.vendor_name}</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>

          {/* Vendor */}
          <div className="grid gap-2">
            <Label className="text-xs font-medium">Vendor *</Label>
            <Select value={form.vendor_id} onValueChange={v => setForm(p => ({ ...p, vendor_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
              <SelectContent>{vendors.filter(v => v.is_active).map(v => (
                <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Invoice Number</Label>
              <Input value={form.invoice_number} onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} placeholder="INV-001" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Invoice Date</Label>
              <Input type="date" value={form.invoice_date} onChange={e => setForm(p => ({ ...p, invoice_date: e.target.value }))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Invoice Amount *</Label>
              <Input type="number" value={form.invoice_amount} onChange={e => setForm(p => ({ ...p, invoice_amount: e.target.value }))} placeholder="0" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Amount Paid</Label>
              <Input type="number" value={form.paid_amount} onChange={e => setForm(p => ({ ...p, paid_amount: e.target.value }))} placeholder="0" />
            </div>
          </div>

          {/* 3-way matching warning */}
          {hasMismatch && (
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Invoice amount (₹{invoiceAmt.toLocaleString('en-IN')}) doesn't match PO total (₹{poTotal.toLocaleString('en-IN')}). Verify before proceeding.</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Payment Method</Label>
              <Select value={form.payment_method} onValueChange={v => setForm(p => ({ ...p, payment_method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAYMENT_METHODS.map(m => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Payment Reference</Label>
              <Input value={form.payment_reference} onChange={e => setForm(p => ({ ...p, payment_reference: e.target.value }))} placeholder="Transaction ID" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Due Date</Label>
              <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs font-medium">Payment Date</Label>
              <Input type="date" value={form.payment_date} onChange={e => setForm(p => ({ ...p, payment_date: e.target.value }))} />
            </div>
          </div>

          <div className="grid gap-2">
            <Label className="text-xs font-medium">Notes</Label>
            <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
          </div>

          {/* Balance preview */}
          {invoiceAmt > 0 && (
            <div className="bg-muted/30 rounded-lg p-3 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Balance Amount</span>
              <span className="font-bold text-primary">₹{(invoiceAmt - (Number(form.paid_amount) || 0)).toLocaleString('en-IN')}</span>
            </div>
          )}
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
