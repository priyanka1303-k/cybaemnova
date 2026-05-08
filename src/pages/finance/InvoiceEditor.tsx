import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, ArrowLeft, Wallet, Printer, Send, Save } from 'lucide-react';
import { useGstInvoice, useSaveGstInvoice, useRecordPayment, type GstInvoiceItem } from '@/hooks/useGstInvoices';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import StatusChip from '@/components/finance/ui/StatusChip';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import FloatingActionBar from '@/components/finance/ui/FloatingActionBar';
import { fmtINR } from '@/lib/finance/format';

const blankItem = (pos: number): GstInvoiceItem => ({
  position: pos, item_name: '', hsn_sac_code: '', quantity: 1, unit: 'Nos',
  rate: 0, discount_percent: 0, tax_rate: 18,
  taxable_amount: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0, total: 0,
});

export default function InvoiceEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const fromSO = params.get('from_so');
  const fromQuotation = params.get('from_quotation');
  const navigate = useNavigate();
  const isNew = !id || id === 'new';
  const { data } = useGstInvoice(isNew ? undefined : id);
  const save = useSaveGstInvoice();
  const recordPay = useRecordPayment();
  const [payOpen, setPayOpen] = useState(false);
  const [payment, setPayment] = useState({ amount: 0, payment_date: format(new Date(), 'yyyy-MM-dd'), method: 'bank_transfer', reference_number: '', bank_name: '', notes: '' });

  const [header, setHeader] = useState({
    business_name: '', contact_person: '', contact_email: '',
    billing_address: '',
    client_gstin: '', client_state: '', place_of_supply: '',
    supplier_gstin: '', supplier_state: '',
    invoice_date: format(new Date(), 'yyyy-MM-dd'),
    due_date: format(new Date(Date.now() + 30 * 86400000), 'yyyy-MM-dd'),
    notes: '', terms_conditions: '',
    status: 'draft' as const,
    invoice_type: 'tax_invoice',
  });
  const [isInterState, setIsInterState] = useState(false);
  const [items, setItems] = useState<GstInvoiceItem[]>([blankItem(1)]);

  useEffect(() => {
    if (data?.invoice) {
      const i = data.invoice;
      setHeader({
        business_name: i.business_name,
        contact_person: i.contact_person || '',
        contact_email: i.contact_email || '',
        billing_address: i.billing_address || '',
        client_gstin: i.client_gstin || '',
        client_state: i.client_state || '',
        place_of_supply: i.place_of_supply || '',
        supplier_gstin: i.supplier_gstin || '',
        supplier_state: i.supplier_state || '',
        invoice_date: i.invoice_date,
        due_date: i.due_date || '',
        notes: i.notes || '',
        terms_conditions: i.terms_conditions || '',
        status: i.status as any,
        invoice_type: i.invoice_type,
      });
      setIsInterState(i.is_inter_state);
      setItems(data.items.length ? data.items : [blankItem(1)]);
    }
  }, [data]);

  // Prefill from sales order
  useEffect(() => {
    if (!fromSO || !isNew) return;
    (async () => {
      const [so, soItems] = await Promise.all([
        (supabase as any).from('sales_orders').select('*').eq('id', fromSO).maybeSingle(),
        (supabase as any).from('sales_order_items').select('*').eq('sales_order_id', fromSO).order('position'),
      ]);
      if (!so.data) return;
      setHeader(h => ({
        ...h,
        business_name: so.data.business_name,
        contact_person: so.data.contact_person || '',
        contact_email: so.data.contact_email || '',
        billing_address: so.data.billing_address || '',
        client_gstin: so.data.client_gstin || '',
        client_state: so.data.client_state || '',
        place_of_supply: so.data.place_of_supply || '',
        terms_conditions: so.data.terms_conditions || '',
      }));
      setIsInterState(!!so.data.igst_amount);
      if (soItems.data?.length) {
        setItems(soItems.data.map((it: any, idx: number) => ({
          position: idx + 1,
          item_name: it.item_name,
          description: it.description,
          hsn_sac_code: it.hsn_sac_code || '',
          quantity: Number(it.quantity),
          unit: it.unit,
          rate: Number(it.rate),
          discount_percent: Number(it.discount_percent),
          tax_rate: Number(it.tax_rate),
          taxable_amount: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0, total: 0,
        })));
      }
    })();
  }, [fromSO, isNew]);

  // Prefill from quotation directly
  useEffect(() => {
    if (!fromQuotation || !isNew) return;
    (async () => {
      const { data: q } = await (supabase as any).from('quotations').select('*').eq('id', fromQuotation).maybeSingle();
      if (!q) return;
      setHeader(h => ({
        ...h, business_name: q.business_name, contact_person: q.contact_person || '',
        contact_email: q.contact_email || '', billing_address: q.client_address || '',
        client_gstin: q.client_tax_id || '', terms_conditions: q.terms_conditions || '',
      }));
      const lines: any[] = q.line_items || q.services || [];
      if (lines.length) {
        setItems(lines.map((l, idx) => ({
          position: idx + 1,
          item_name: l.name || l.item_name || l.description || 'Item',
          hsn_sac_code: l.hsn_sac_code || '',
          quantity: Number(l.quantity || l.qty || 1),
          unit: l.unit || 'Nos',
          rate: Number(l.rate || l.price || l.unit_price || 0),
          discount_percent: Number(l.discount_percent || 0),
          tax_rate: Number(l.tax_rate || 18),
          taxable_amount: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0, total: 0,
        })));
      }
    })();
  }, [fromQuotation, isNew]);

  const totals = useMemo(() => calcDocTotals(items, isInterState), [items, isInterState]);

  const updateItem = (idx: number, patch: Partial<GstInvoiceItem>) => {
    setItems(prev => prev.map((it, i) => {
      if (i !== idx) return it;
      const merged = { ...it, ...patch };
      const c = calcLine(merged, isInterState);
      return { ...merged, ...c };
    }));
  };

  const handleSave = async (newStatus?: string) => {
    if (!header.business_name) return;
    const computedItems = items.map(it => ({ ...it, ...calcLine(it, isInterState) }));
    const id2 = await save.mutateAsync({
      id: isNew ? undefined : id,
      invoice: {
        ...header,
        status: (newStatus || header.status) as any,
        sales_order_id: fromSO || data?.invoice.sales_order_id || null,
        is_inter_state: isInterState,
        currency: 'INR',
        ...totals,
        amount_due: totals.total_amount - (data?.invoice.amount_paid || 0),
      } as any,
      items: computedItems,
    });
    navigate(`/finance/invoices/${id2}`);
  };

  const handleRecordPayment = async () => {
    if (!id || isNew || payment.amount <= 0) return;
    await recordPay.mutateAsync({ ...payment, invoice_id: id });
    setPayOpen(false);
    setPayment({ amount: 0, payment_date: format(new Date(), 'yyyy-MM-dd'), method: 'bank_transfer', reference_number: '', bank_name: '', notes: '' });
  };

  const isPaid = data?.invoice.status === 'paid';
  const isCancelled = data?.invoice.status === 'cancelled';
  const locked = isPaid || isCancelled;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate('/finance/invoices')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
          {data?.invoice && (
            <Badge variant="secondary" className="capitalize">{data.invoice.status}</Badge>
          )}
        </div>
        <div className="flex gap-2">
          {!isNew && (
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Print
            </Button>
          )}
          {!isNew && !isPaid && !isCancelled && (
            <Button variant="outline" onClick={() => { setPayment(p => ({ ...p, amount: data?.invoice.amount_due || 0 })); setPayOpen(true); }}>
              <Wallet className="h-4 w-4 mr-2" /> Record Payment
            </Button>
          )}
          {!locked && <Button variant="outline" onClick={() => handleSave('draft')} disabled={save.isPending}>{isNew ? 'Save Draft' : 'Update'}</Button>}
          {!locked && <Button onClick={() => handleSave(isNew ? 'sent' : (data?.invoice.status || 'sent'))} disabled={save.isPending}>{isNew ? 'Save & Send' : 'Update & Save'}</Button>}
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Invoice Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><Label>Invoice Type</Label>
            <Select value={header.invoice_type} onValueChange={v => setHeader({ ...header, invoice_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="tax_invoice">Tax Invoice</SelectItem>
                <SelectItem value="proforma">Proforma Invoice</SelectItem>
                <SelectItem value="credit_note">Credit Note</SelectItem>
                <SelectItem value="export">Export Invoice</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Invoice Date</Label><Input type="date" value={header.invoice_date} onChange={e => setHeader({ ...header, invoice_date: e.target.value })} /></div>
          <div><Label>Due Date</Label><Input type="date" value={header.due_date} onChange={e => setHeader({ ...header, due_date: e.target.value })} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Bill To</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
          <div><Label>Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
          <div><Label>Client GSTIN</Label><Input value={header.client_gstin} onChange={e => setHeader({ ...header, client_gstin: e.target.value.toUpperCase() })} /></div>
          <div><Label>Client State</Label><Input value={header.client_state} onChange={e => setHeader({ ...header, client_state: e.target.value })} /></div>
          <div><Label>Place of Supply</Label><Input value={header.place_of_supply} onChange={e => setHeader({ ...header, place_of_supply: e.target.value })} /></div>
          <div className="md:col-span-2"><Label>Billing Address</Label><Textarea rows={2} value={header.billing_address} onChange={e => setHeader({ ...header, billing_address: e.target.value })} /></div>
          <div className="flex items-center gap-3 md:col-span-2">
            <Switch checked={isInterState} onCheckedChange={setIsInterState} id="igst" />
            <Label htmlFor="igst">Inter-state supply (IGST)</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          {!locked && <Button size="sm" variant="outline" onClick={() => setItems([...items, blankItem(items.length + 1)])}>
            <Plus className="h-4 w-4 mr-1" /> Add Item
          </Button>}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">Item</TableHead>
                <TableHead>HSN/SAC</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Disc %</TableHead>
                <TableHead>GST %</TableHead>
                <TableHead className="text-right">Total</TableHead>
                {!locked && <TableHead></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((it, idx) => {
                const c = calcLine(it, isInterState);
                return (
                  <TableRow key={idx}>
                    <TableCell><Input disabled={locked} value={it.item_name} onChange={e => updateItem(idx, { item_name: e.target.value })} /></TableCell>
                    <TableCell><Input disabled={locked} className="w-24" value={it.hsn_sac_code || ''} onChange={e => updateItem(idx, { hsn_sac_code: e.target.value })} /></TableCell>
                    <TableCell><Input disabled={locked} className="w-20" type="number" value={it.quantity} onChange={e => updateItem(idx, { quantity: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input disabled={locked} className="w-28" type="number" value={it.rate} onChange={e => updateItem(idx, { rate: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input disabled={locked} className="w-20" type="number" value={it.discount_percent} onChange={e => updateItem(idx, { discount_percent: Number(e.target.value) })} /></TableCell>
                    <TableCell>
                      <Select disabled={locked} value={String(it.tax_rate)} onValueChange={v => updateItem(idx, { tax_rate: Number(v) })}>
                        <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                        <SelectContent>{GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right font-medium">₹{c.total.toLocaleString('en-IN')}</TableCell>
                    {!locked && <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <div className="mt-4 flex justify-end">
            <div className="w-full md:w-80 space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>₹{totals.subtotal.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>Discount</span><span>-₹{totals.discount_amount.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>Taxable</span><span>₹{totals.taxable_amount.toLocaleString('en-IN')}</span></div>
              {isInterState ? (
                <div className="flex justify-between"><span>IGST</span><span>₹{totals.igst_amount.toLocaleString('en-IN')}</span></div>
              ) : (
                <>
                  <div className="flex justify-between"><span>CGST</span><span>₹{totals.cgst_amount.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>SGST</span><span>₹{totals.sgst_amount.toLocaleString('en-IN')}</span></div>
                </>
              )}
              <div className="flex justify-between font-bold text-base pt-2 border-t"><span>Total</span><span>₹{totals.total_amount.toLocaleString('en-IN')}</span></div>
              {data?.invoice && (
                <>
                  <div className="flex justify-between text-emerald-700"><span>Paid</span><span>₹{Number(data.invoice.amount_paid).toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-amber-700 font-medium"><span>Due</span><span>₹{Number(data.invoice.amount_due).toLocaleString('en-IN')}</span></div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {data?.payments && data.payments.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Payment History</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.payments.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{format(new Date(p.payment_date), 'dd MMM yyyy')}</TableCell>
                    <TableCell className="capitalize">{p.method.replace('_', ' ')}</TableCell>
                    <TableCell>{p.reference_number || '-'}</TableCell>
                    <TableCell className="text-right font-semibold">₹{Number(p.amount).toLocaleString('en-IN')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Amount *</Label><Input type="number" value={payment.amount} onChange={e => setPayment({ ...payment, amount: Number(e.target.value) })} /></div>
            <div><Label>Payment Date</Label><Input type="date" value={payment.payment_date} onChange={e => setPayment({ ...payment, payment_date: e.target.value })} /></div>
            <div><Label>Method</Label>
              <Select value={payment.method} onValueChange={v => setPayment({ ...payment, method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Reference Number</Label><Input value={payment.reference_number} onChange={e => setPayment({ ...payment, reference_number: e.target.value })} /></div>
            <div><Label>Bank Name</Label><Input value={payment.bank_name} onChange={e => setPayment({ ...payment, bank_name: e.target.value })} /></div>
            <div><Label>Notes</Label><Textarea rows={2} value={payment.notes} onChange={e => setPayment({ ...payment, notes: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment} disabled={recordPay.isPending || payment.amount <= 0}>Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
