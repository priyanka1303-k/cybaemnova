import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Trash2, Plus, ArrowLeft, Receipt, Save, GripVertical, ShoppingCart } from 'lucide-react';
import { useSalesOrder, useSaveSalesOrder, type SalesOrderItem } from '@/hooks/useSalesOrders';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { supabase } from '@/integrations/supabase/client';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import FloatingActionBar from '@/components/finance/ui/FloatingActionBar';
import StatusChip from '@/components/finance/ui/StatusChip';
import DocumentActionToolbar from '@/components/finance/ui/DocumentActionToolbar';
import PrintPreviewModal from '@/components/finance/ui/PrintPreviewModal';
import DocumentPrintFrame from '@/components/finance/print/DocumentPrintFrame';
import { useBrandForPrint, useDocumentPrint } from '@/hooks/useDocumentPrint';
import { useSoftDelete, useRestoreDocuments } from '@/hooks/useFinanceSoftDelete';
import { fmtINR } from '@/lib/finance/format';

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

  const isDeleted = !!(data?.order as any)?.deleted_at;
  const docNumber = (data?.order as any)?.so_number || 'DRAFT';
  const brand = useBrandForPrint();
  const softDelete = useSoftDelete('sales_orders');
  const restore = useRestoreDocuments('sales_orders');
  const { printRef, previewOpen, setPreviewOpen, busy, handlers } = useDocumentPrint({
    docType: 'sales_order', docId: isNew ? undefined : id, docNumber,
    recipientEmail: header.contact_email, totalLabel: fmtINR(totals.total_amount),
  });

  const handleSoftDelete = async () => {
    if (!id || isNew) return;
    const reason = window.prompt('Optional reason (kept for audit):') ?? undefined;
    await softDelete.mutateAsync({ ids: [id], reason });
    navigate('/finance/sales-orders');
  };

  return (
    <div className="space-y-4 pb-24 screen-only">
      <div className="sticky top-0 z-20 -mx-4 md:-mx-6 px-4 md:px-6 py-3 bg-[hsl(var(--finance-glass))] backdrop-blur-xl border-b border-[hsl(var(--finance-glass-border))]">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" onClick={() => navigate('/finance/sales-orders')}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
            </Button>
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2 min-w-0">
              <ShoppingCart className="h-4 w-4 text-muted-foreground shrink-0" />
              <h1 className="text-base font-semibold truncate">
                {isNew ? 'New Sales Order' : docNumber}
              </h1>
              <StatusChip status={header.status} />
              {isDeleted && <span className="text-[11px] font-semibold uppercase tracking-wider text-destructive">In Trash</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isNew && (
              <DocumentActionToolbar
                isBusy={busy}
                isDeleted={isDeleted}
                permissions={{ canHardDelete: false }}
                onPreview={handlers.onPreview}
                onPrint={handlers.onPrint}
                onDownloadPdf={handlers.onDownloadPdf}
                onEmail={handlers.onEmail}
                onWhatsApp={handlers.onWhatsApp}
                onShare={handlers.onShare}
                onDuplicate={() => navigate('/finance/sales-orders/new')}
                onSoftDelete={handleSoftDelete}
                onRestore={() => restore.mutate([id!])}
              />
            )}
            {!isNew && data?.order.status !== 'cancelled' && (
              <Button variant="outline" size="sm" onClick={convertToInvoice}>
                <Receipt className="h-4 w-4 mr-1.5" /> Convert to Invoice
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        <div className="space-y-4 min-w-0">
          <FinanceCard className="p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Customer</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Billing & shipping for this order</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><Label className="text-xs">Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
              <div><Label className="text-xs">Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
              <div><Label className="text-xs">Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
              <div><Label className="text-xs">Phone</Label><Input value={header.contact_phone} onChange={e => setHeader({ ...header, contact_phone: e.target.value })} /></div>
              <div className="md:col-span-2"><Label className="text-xs">Billing Address</Label><Textarea rows={2} value={header.billing_address} onChange={e => setHeader({ ...header, billing_address: e.target.value })} /></div>
              <div className="md:col-span-2"><Label className="text-xs">Shipping Address</Label><Textarea rows={2} value={header.shipping_address} onChange={e => setHeader({ ...header, shipping_address: e.target.value })} /></div>
              <div><Label className="text-xs">Client GSTIN</Label><Input value={header.client_gstin} onChange={e => setHeader({ ...header, client_gstin: e.target.value.toUpperCase() })} placeholder="22AAAAA0000A1Z5" /></div>
              <div><Label className="text-xs">Client State</Label><Input value={header.client_state} onChange={e => setHeader({ ...header, client_state: e.target.value })} /></div>
              <div><Label className="text-xs">Place of Supply</Label><Input value={header.place_of_supply} onChange={e => setHeader({ ...header, place_of_supply: e.target.value })} /></div>
              <div><Label className="text-xs">Expected Delivery</Label><Input type="date" value={header.expected_delivery} onChange={e => setHeader({ ...header, expected_delivery: e.target.value })} /></div>
            </div>
          </FinanceCard>

          <FinanceCard className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Line Items</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{items.length} item{items.length !== 1 ? 's' : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <Switch checked={isInterState} onCheckedChange={setIsInterState} />
                  <span>IGST (Inter-state)</span>
                </label>
                <Button size="sm" onClick={() => setItems([...items, blankItem(items.length + 1)])}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Item
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border/60 overflow-hidden">
              <div className="grid grid-cols-[24px_1fr_100px_70px_100px_70px_80px_100px_36px] gap-2 px-3 py-2 bg-muted/40 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                <div></div><div>Item</div><div>HSN/SAC</div><div>Qty</div><div>Rate</div><div>Disc%</div><div>GST%</div><div className="text-right">Total</div><div></div>
              </div>
              <div className="divide-y divide-border/50">
                {items.map((it, idx) => {
                  const c = calcLine(it, isInterState);
                  return (
                    <div key={idx} className="grid grid-cols-[24px_1fr_100px_70px_100px_70px_80px_100px_36px] gap-2 px-3 py-2 items-center hover:bg-muted/20">
                      <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50" />
                      <Input className="h-8 text-sm" value={it.item_name} onChange={e => updateItem(idx, { item_name: e.target.value })} placeholder="Item / service" />
                      <Input className="h-8 text-sm font-mono" value={it.hsn_sac_code || ''} onChange={e => updateItem(idx, { hsn_sac_code: e.target.value })} />
                      <Input className="h-8 text-sm tabular-nums" type="number" value={it.quantity} onChange={e => updateItem(idx, { quantity: Number(e.target.value) })} />
                      <Input className="h-8 text-sm tabular-nums" type="number" value={it.rate} onChange={e => updateItem(idx, { rate: Number(e.target.value) })} />
                      <Input className="h-8 text-sm tabular-nums" type="number" value={it.discount_percent} onChange={e => updateItem(idx, { discount_percent: Number(e.target.value) })} />
                      <Select value={String(it.tax_rate)} onValueChange={v => updateItem(idx, { tax_rate: Number(v) })}>
                        <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}</SelectContent>
                      </Select>
                      <div className="text-right text-sm font-semibold tabular-nums">{fmtINR(c.total)}</div>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          </FinanceCard>

          <FinanceCard className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label className="text-xs">Internal Notes</Label><Textarea rows={4} value={header.notes} onChange={e => setHeader({ ...header, notes: e.target.value })} /></div>
            <div><Label className="text-xs">Terms & Conditions</Label><Textarea rows={4} value={header.terms_conditions} onChange={e => setHeader({ ...header, terms_conditions: e.target.value })} /></div>
          </FinanceCard>
        </div>

        <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
          <FinanceCard className="p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Order Summary</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{fmtINR(totals.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="tabular-nums text-[hsl(var(--finance-overdue))]">-{fmtINR(totals.discount_amount)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border/50"><span className="text-muted-foreground">Taxable</span><span className="tabular-nums">{fmtINR(totals.taxable_amount)}</span></div>
              {isInterState ? (
                <div className="flex justify-between"><span className="text-muted-foreground">IGST</span><span className="tabular-nums">{fmtINR(totals.igst_amount)}</span></div>
              ) : (
                <>
                  <div className="flex justify-between"><span className="text-muted-foreground">CGST</span><span className="tabular-nums">{fmtINR(totals.cgst_amount)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">SGST</span><span className="tabular-nums">{fmtINR(totals.sgst_amount)}</span></div>
                </>
              )}
              <div className="flex justify-between pt-3 mt-2 border-t-2 border-border">
                <span className="text-sm font-semibold">Order Total</span>
                <span className="text-xl font-bold tabular-nums text-[hsl(var(--finance-revenue))]">{fmtINR(totals.total_amount)}</span>
              </div>
            </div>
          </FinanceCard>
        </div>
      </div>

      <FloatingActionBar
        left={<span className="text-muted-foreground">Order <span className="font-semibold text-foreground tabular-nums">{fmtINR(totals.total_amount)}</span></span>}
        right={<>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={save.isPending}>
            <Save className="h-4 w-4 mr-1.5" /> {isNew ? 'Save Draft' : 'Update Draft'}
          </Button>
          <Button onClick={() => handleSave('approved')} disabled={save.isPending}>
            {isNew ? 'Approve & Save' : 'Update & Approve'}
          </Button>
        </>}
      />

      <PrintPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={`Preview · ${docNumber}`}
        busy={busy}
        onPrint={handlers.onPrint}
        onDownloadPdf={handlers.onDownloadPdf}
        onEmail={handlers.onEmail}
        onWhatsApp={handlers.onWhatsApp}
      >
        <DocumentPrintFrame
          innerRef={printRef}
          header={{
            doc_label: 'SALES ORDER',
            doc_number: docNumber,
            doc_date: (data?.order as any)?.order_date || (data?.order as any)?.created_at,
            validity_label: 'Expected Delivery', validity_value: header.expected_delivery || undefined,
            status: header.status,
            is_inter_state: isInterState,
            business_name: header.business_name,
            contact_person: header.contact_person, contact_email: header.contact_email,
            billing_address: header.billing_address, client_gstin: header.client_gstin,
            client_state: header.client_state, place_of_supply: header.place_of_supply,
            notes: header.notes, terms_conditions: header.terms_conditions,
          }}
          items={items.map(it => ({ ...it, ...calcLine(it as any, isInterState) }))}
          totals={totals}
          brand={brand}
        />
      </PrintPreviewModal>

      <div className="hidden print:block" aria-hidden>
        <DocumentPrintFrame
          header={{
            doc_label: 'SALES ORDER', doc_number: docNumber,
            doc_date: (data?.order as any)?.created_at,
            validity_label: 'Expected Delivery', validity_value: header.expected_delivery || undefined,
            status: header.status, is_inter_state: isInterState,
            business_name: header.business_name,
            contact_person: header.contact_person, contact_email: header.contact_email,
            billing_address: header.billing_address, client_gstin: header.client_gstin,
            client_state: header.client_state, place_of_supply: header.place_of_supply,
            notes: header.notes, terms_conditions: header.terms_conditions,
          }}
          items={items.map(it => ({ ...it, ...calcLine(it as any, isInterState) }))}
          totals={totals}
          brand={brand}
        />
      </div>
    </div>
  );
}
