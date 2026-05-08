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
import { Trash2, Plus, ArrowLeft, Receipt } from 'lucide-react';
import { useSalesOrder, useSaveSalesOrder, type SalesOrderItem } from '@/hooks/useSalesOrders';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { supabase } from '@/integrations/supabase/client';

const blankItem = (pos: number): SalesOrderItem => ({
  position: pos, item_name: '', hsn_sac_code: '', quantity: 1, unit: 'Nos',
  rate: 0, discount_percent: 0, tax_rate: 18,
  taxable_amount: 0, tax_amount: 0, total: 0,
});

export default function SalesOrderEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const fromQuotation = params.get('from_quotation');
  const navigate = useNavigate();
  const isNew = !id || id === 'new';
  const { data } = useSalesOrder(isNew ? undefined : id);
  const save = useSaveSalesOrder();

  const [header, setHeader] = useState({
    business_name: '', contact_person: '', contact_email: '', contact_phone: '',
    billing_address: '', shipping_address: '',
    client_gstin: '', client_state: '', place_of_supply: '',
    expected_delivery: '', notes: '', terms_conditions: '',
    status: 'draft' as const,
  });
  const [isInterState, setIsInterState] = useState(false);
  const [items, setItems] = useState<SalesOrderItem[]>([blankItem(1)]);

  useEffect(() => {
    if (data?.order) {
      setHeader({
        business_name: data.order.business_name,
        contact_person: data.order.contact_person || '',
        contact_email: data.order.contact_email || '',
        contact_phone: data.order.contact_phone || '',
        billing_address: data.order.billing_address || '',
        shipping_address: data.order.shipping_address || '',
        client_gstin: data.order.client_gstin || '',
        client_state: data.order.client_state || '',
        place_of_supply: data.order.place_of_supply || '',
        expected_delivery: data.order.expected_delivery || '',
        notes: data.order.notes || '',
        terms_conditions: data.order.terms_conditions || '',
        status: data.order.status as any,
      });
      setIsInterState(!!data.order.igst_amount);
      setItems(data.items.length ? data.items : [blankItem(1)]);
    }
  }, [data]);

  // Prefill from quotation
  useEffect(() => {
    if (!fromQuotation || !isNew) return;
    (async () => {
      const { data: q } = await (supabase as any).from('quotations').select('*').eq('id', fromQuotation).maybeSingle();
      if (!q) return;
      setHeader(h => ({
        ...h,
        business_name: q.business_name,
        contact_person: q.contact_person || '',
        contact_email: q.contact_email || '',
        contact_phone: q.contact_phone || '',
        billing_address: q.client_address || '',
        client_gstin: q.client_tax_id || '',
        client_state: q.client_country || '',
        terms_conditions: q.terms_conditions || '',
      }));
      const lines: any[] = q.line_items || q.services || [];
      if (lines.length) {
        setItems(lines.map((l, idx) => ({
          position: idx + 1,
          item_name: l.name || l.item_name || l.description || 'Item',
          description: l.description,
          hsn_sac_code: l.hsn_sac_code || '',
          quantity: Number(l.quantity || l.qty || 1),
          unit: l.unit || 'Nos',
          rate: Number(l.rate || l.price || l.unit_price || 0),
          discount_percent: Number(l.discount_percent || 0),
          tax_rate: Number(l.tax_rate || 18),
          taxable_amount: 0, tax_amount: 0, total: 0,
        })));
      }
    })();
  }, [fromQuotation, isNew]);

  const totals = useMemo(() => calcDocTotals(items, isInterState), [items, isInterState]);

  const updateItem = (idx: number, patch: Partial<SalesOrderItem>) => {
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
      order: {
        ...header,
        status: (newStatus || header.status) as any,
        quotation_id: fromQuotation || data?.order.quotation_id || null,
        currency: 'INR',
        ...totals,
      } as any,
      items: computedItems,
    });
    navigate(`/finance/sales-orders/${id2}`);
  };

  const convertToInvoice = () => {
    if (id) navigate(`/finance/invoices/new?from_so=${id}`);
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/finance/sales-orders')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <div className="flex gap-2">
          {!isNew && data?.order.status !== 'cancelled' && (
            <Button variant="outline" onClick={convertToInvoice}>
              <Receipt className="h-4 w-4 mr-2" /> Convert to Invoice
            </Button>
          )}
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={save.isPending}>{isNew ? 'Save Draft' : 'Update Draft'}</Button>
          <Button onClick={() => handleSave('approved')} disabled={save.isPending}>{isNew ? 'Approve & Save' : 'Update & Approve'}</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Customer Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
          <div><Label>Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={header.contact_phone} onChange={e => setHeader({ ...header, contact_phone: e.target.value })} /></div>
          <div className="md:col-span-2"><Label>Billing Address</Label><Textarea rows={2} value={header.billing_address} onChange={e => setHeader({ ...header, billing_address: e.target.value })} /></div>
          <div><Label>Client GSTIN</Label><Input value={header.client_gstin} onChange={e => setHeader({ ...header, client_gstin: e.target.value.toUpperCase() })} placeholder="22AAAAA0000A1Z5" /></div>
          <div><Label>Client State</Label><Input value={header.client_state} onChange={e => setHeader({ ...header, client_state: e.target.value })} /></div>
          <div><Label>Place of Supply</Label><Input value={header.place_of_supply} onChange={e => setHeader({ ...header, place_of_supply: e.target.value })} /></div>
          <div><Label>Expected Delivery</Label><Input type="date" value={header.expected_delivery} onChange={e => setHeader({ ...header, expected_delivery: e.target.value })} /></div>
          <div className="flex items-center gap-3 md:col-span-2 mt-2">
            <Switch checked={isInterState} onCheckedChange={setIsInterState} id="igst" />
            <Label htmlFor="igst">Inter-state supply (apply IGST instead of CGST + SGST)</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Line Items</CardTitle>
          <Button size="sm" variant="outline" onClick={() => setItems([...items, blankItem(items.length + 1)])}>
            <Plus className="h-4 w-4 mr-1" /> Add Item
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[180px]">Item</TableHead>
                <TableHead>HSN/SAC</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Disc %</TableHead>
                <TableHead>GST %</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((it, idx) => {
                const c = calcLine(it, isInterState);
                return (
                  <TableRow key={idx}>
                    <TableCell><Input value={it.item_name} onChange={e => updateItem(idx, { item_name: e.target.value })} placeholder="Item / service" /></TableCell>
                    <TableCell><Input className="w-24" value={it.hsn_sac_code || ''} onChange={e => updateItem(idx, { hsn_sac_code: e.target.value })} /></TableCell>
                    <TableCell><Input className="w-20" type="number" value={it.quantity} onChange={e => updateItem(idx, { quantity: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input className="w-28" type="number" value={it.rate} onChange={e => updateItem(idx, { rate: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input className="w-20" type="number" value={it.discount_percent} onChange={e => updateItem(idx, { discount_percent: Number(e.target.value) })} /></TableCell>
                    <TableCell>
                      <Select value={String(it.tax_rate)} onValueChange={v => updateItem(idx, { tax_rate: Number(v) })}>
                        <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                        <SelectContent>{GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right font-medium">₹{c.total.toLocaleString('en-IN')}</TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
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
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><Label>Notes</Label><Textarea rows={3} value={header.notes} onChange={e => setHeader({ ...header, notes: e.target.value })} /></div>
          <div><Label>Terms & Conditions</Label><Textarea rows={3} value={header.terms_conditions} onChange={e => setHeader({ ...header, terms_conditions: e.target.value })} /></div>
        </CardContent>
      </Card>
    </div>
  );
}
