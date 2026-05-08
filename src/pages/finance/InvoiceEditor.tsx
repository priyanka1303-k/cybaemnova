import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Trash2, Plus, ArrowLeft, Wallet, Send, Save } from 'lucide-react';
import { useGstInvoice, useSaveGstInvoice, useRecordPayment, type GstInvoiceItem } from '@/hooks/useGstInvoices';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import StatusChip from '@/components/finance/ui/StatusChip';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import FloatingActionBar from '@/components/finance/ui/FloatingActionBar';
import DocumentActionToolbar from '@/components/finance/ui/DocumentActionToolbar';
import PrintPreviewModal from '@/components/finance/ui/PrintPreviewModal';
import InvoicePrintFrame from '@/components/finance/print/InvoicePrintFrame';
import { downloadElementAsPdf, exportElementToPdf } from '@/lib/finance/pdfEngine';
import { useBrands } from '@/hooks/useDocumentTemplates';
import { useSoftDelete, useRestoreDocuments } from '@/hooks/useFinanceSoftDelete';
import { logDocumentAction } from '@/lib/finance/documentAudit';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const { data: brands = [] } = useBrands();
  const { tenantId } = useTenantFilter();
  const softDelete = useSoftDelete('gst_invoices');
  const restore = useRestoreDocuments('gst_invoices');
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
  const isDeleted = !!(data?.invoice as any)?.deleted_at;

  // Brand for printable preview (default brand or first available)
  const defaultBrand = brands.find(b => b.is_default) ?? brands[0];
  const brandData = useMemo(() => ({
    name: defaultBrand?.name || 'Your Company',
    legalName: defaultBrand?.legal_name || undefined,
    address: typeof defaultBrand?.address === 'object' && defaultBrand?.address
      ? Object.values(defaultBrand.address).filter(Boolean).join(', ')
      : undefined,
    gstin: defaultBrand?.gst_number || header.supplier_gstin || undefined,
    pan: defaultBrand?.pan_number || undefined,
    logoUrl: defaultBrand?.logo_url || undefined,
    signatureUrl: defaultBrand?.signature_url || undefined,
    upiId: defaultBrand?.upi_id || undefined,
    bankName: (defaultBrand?.bank_details as any)?.bank_name || undefined,
    bankAccount: (defaultBrand?.bank_details as any)?.account_number || undefined,
    bankIfsc: (defaultBrand?.bank_details as any)?.ifsc || undefined,
    primaryColor: defaultBrand?.color_primary || '#4F46E5',
    footerText: defaultBrand?.footer_text || undefined,
  }), [defaultBrand, header.supplier_gstin]);

  const printDocNumber = data?.invoice.invoice_number || 'DRAFT';
  const filename = `${printDocNumber.replace(/[^a-z0-9-]/gi, '_')}.pdf`;

  const audit = (action: Parameters<typeof logDocumentAction>[0]['action']) => {
    if (!tenantId || !id || isNew) return;
    logDocumentAction({ tenantId, docType: 'tax_invoice', docId: id, action });
  };

  const handlePrint = () => {
    setPreviewOpen(true);
    setTimeout(() => { window.print(); audit('print'); }, 350);
  };
  const handleDownloadPdf = async () => {
    if (!printRef.current) { setPreviewOpen(true); toast.info('Opening preview…'); return; }
    setBusy(true);
    try {
      await downloadElementAsPdf(printRef.current, { filename });
      audit('pdf_download');
      toast.success('PDF downloaded');
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const handleEmail = async () => {
    if (!header.contact_email) { toast.error('Add a customer email first'); return; }
    if (!printRef.current) { setPreviewOpen(true); toast.info('Open preview, then click Email again'); return; }
    setBusy(true);
    try {
      const blob = await exportElementToPdf(printRef.current, { filename });
      const url = URL.createObjectURL(blob);
      const subject = encodeURIComponent(`Invoice ${printDocNumber}`);
      const body = encodeURIComponent(`Hi,\n\nPlease find attached invoice ${printDocNumber} for ${fmtINR(totals.total_amount)}.\n\nThank you.`);
      window.open(`mailto:${header.contact_email}?subject=${subject}&body=${body}`, '_blank');
      // Also offer the PDF for manual attach
      const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      audit('email');
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const handleWhatsApp = () => {
    const text = encodeURIComponent(`Hi, sharing invoice ${printDocNumber} for ${fmtINR(totals.total_amount)}.`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    audit('whatsapp');
  };
  const handleShare = async () => {
    const url = window.location.href;
    try { await navigator.clipboard.writeText(url); toast.success('Link copied'); audit('share_link'); }
    catch { toast.error('Could not copy link'); }
  };
  const handleSoftDelete = async () => {
    if (!id || isNew) return;
    const reason = window.prompt('Optional reason for deletion (kept for audit):') ?? undefined;
    await softDelete.mutateAsync({ ids: [id], reason });
    navigate('/finance/invoices');
  };
  const handleRestore = async () => {
    if (!id || isNew) return;
    await restore.mutateAsync([id]);
  };
  const handleDuplicate = () => {
    if (!data) return;
    sessionStorage.setItem('__invoice_duplicate__', JSON.stringify({ header, items, isInterState }));
    navigate('/finance/invoices/new');
    audit('duplicate');
  };

  return (
    <div className="space-y-4 max-w-[1400px] mx-auto pb-24 screen-only">
      {/* Top bar */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/finance/invoices')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Invoices
          </Button>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              {isNew ? 'New Invoice' : data?.invoice.invoice_number || 'Invoice'}
            </h1>
            {data?.invoice && (
              <div className="flex items-center gap-2 mt-0.5">
                <StatusChip status={data.invoice.status} />
                <span className="text-xs text-muted-foreground">
                  Created {format(new Date(data.invoice.invoice_date), 'dd MMM yyyy')}
                </span>
                {isDeleted && <span className="text-[11px] font-semibold uppercase tracking-wider text-destructive">In Trash</span>}
              </div>
            )}
          </div>
        </div>
        {!isNew && (
          <DocumentActionToolbar
            isBusy={busy}
            isDeleted={isDeleted}
            permissions={{ canHardDelete: false, canDelete: !locked }}
            onPreview={() => setPreviewOpen(true)}
            onPrint={handlePrint}
            onDownloadPdf={handleDownloadPdf}
            onEmail={handleEmail}
            onWhatsApp={handleWhatsApp}
            onShare={handleShare}
            onDuplicate={handleDuplicate}
            onSoftDelete={handleSoftDelete}
            onRestore={handleRestore}
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
        {/* Left: Form */}
        <div className="space-y-4 min-w-0">
          <FinanceCard className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Invoice Details</h3>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            </div>
          </FinanceCard>

          <FinanceCard className="p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Bill To</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
              <div><Label>Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
              <div><Label>Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
              <div><Label>Client GSTIN</Label><Input value={header.client_gstin} onChange={e => setHeader({ ...header, client_gstin: e.target.value.toUpperCase() })} /></div>
              <div><Label>Client State</Label><Input value={header.client_state} onChange={e => setHeader({ ...header, client_state: e.target.value })} /></div>
              <div><Label>Place of Supply</Label><Input value={header.place_of_supply} onChange={e => setHeader({ ...header, place_of_supply: e.target.value })} /></div>
              <div className="md:col-span-2"><Label>Billing Address</Label><Textarea rows={2} value={header.billing_address} onChange={e => setHeader({ ...header, billing_address: e.target.value })} /></div>
              <div className="flex items-center gap-3 md:col-span-2 p-3 rounded-lg bg-muted/40">
                <Switch checked={isInterState} onCheckedChange={setIsInterState} id="igst" />
                <Label htmlFor="igst" className="cursor-pointer">Inter-state supply (apply IGST instead of CGST/SGST)</Label>
              </div>
            </div>
          </FinanceCard>

          <FinanceCard className="p-5">
            <div className="flex flex-row items-center justify-between mb-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Line Items</h3>
              {!locked && <Button size="sm" variant="outline" onClick={() => setItems([...items, blankItem(items.length + 1)])}>
                <Plus className="h-4 w-4 mr-1" /> Add Item
              </Button>}
            </div>
            <div className="overflow-x-auto -mx-2">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b border-border/60">
                    <TableHead className="min-w-[200px] text-[11px] uppercase tracking-wider">Item</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wider">HSN/SAC</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wider">Qty</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wider">Rate</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wider">Disc %</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wider">GST %</TableHead>
                    <TableHead className="text-right text-[11px] uppercase tracking-wider">Total</TableHead>
                    {!locked && <TableHead></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((it, idx) => {
                    const c = calcLine(it, isInterState);
                    return (
                      <TableRow key={idx} className="border-b border-border/30">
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
                        <TableCell className="text-right font-semibold tabular-nums">{fmtINR(c.total)}</TableCell>
                        {!locked && <TableCell>
                          <Button size="icon" variant="ghost" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </FinanceCard>

          {data?.payments && data.payments.length > 0 && (
            <FinanceCard className="p-5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Payment History</h3>
              <Table>
                <TableHeader><TableRow className="border-b border-border/60"><TableHead className="text-[11px] uppercase tracking-wider">Date</TableHead><TableHead className="text-[11px] uppercase tracking-wider">Method</TableHead><TableHead className="text-[11px] uppercase tracking-wider">Reference</TableHead><TableHead className="text-right text-[11px] uppercase tracking-wider">Amount</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.payments.map((p: any) => (
                    <TableRow key={p.id} className="border-b border-border/30">
                      <TableCell>{format(new Date(p.payment_date), 'dd MMM yyyy')}</TableCell>
                      <TableCell className="capitalize">{p.method.replace('_', ' ')}</TableCell>
                      <TableCell>{p.reference_number || '-'}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(p.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </FinanceCard>
          )}
        </div>

        {/* Right: Sticky summary */}
        <div className="lg:sticky lg:top-4 self-start space-y-4">
          <FinanceCard variant="glass" className="p-5">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Grand Total</div>
            <div className="text-3xl font-bold tracking-tight mt-1 tabular-nums">{fmtINR(totals.total_amount)}</div>
            {data?.invoice && Number(data.invoice.amount_due) > 0 && (
              <div className="text-xs text-[hsl(var(--finance-overdue))] mt-1 font-medium">
                {fmtINR(data.invoice.amount_due)} outstanding
              </div>
            )}
            <div className="h-px bg-border/60 my-4" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="tabular-nums">{fmtINR(totals.subtotal)}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>Discount</span><span className="tabular-nums">−{fmtINR(totals.discount_amount)}</span></div>
              <div className="flex justify-between"><span>Taxable</span><span className="tabular-nums font-medium">{fmtINR(totals.taxable_amount)}</span></div>
              {isInterState ? (
                <div className="flex justify-between text-muted-foreground"><span>IGST</span><span className="tabular-nums">{fmtINR(totals.igst_amount)}</span></div>
              ) : (
                <>
                  <div className="flex justify-between text-muted-foreground"><span>CGST</span><span className="tabular-nums">{fmtINR(totals.cgst_amount)}</span></div>
                  <div className="flex justify-between text-muted-foreground"><span>SGST</span><span className="tabular-nums">{fmtINR(totals.sgst_amount)}</span></div>
                </>
              )}
              {data?.invoice && (
                <>
                  <div className="h-px bg-border/60 my-2" />
                  <div className="flex justify-between text-[hsl(var(--finance-collected))] font-medium"><span>Paid</span><span className="tabular-nums">{fmtINR(data.invoice.amount_paid)}</span></div>
                  <div className="flex justify-between text-[hsl(var(--finance-overdue))] font-semibold"><span>Balance Due</span><span className="tabular-nums">{fmtINR(data.invoice.amount_due)}</span></div>
                </>
              )}
            </div>
          </FinanceCard>

          {!isNew && !isPaid && !isCancelled && (
            <Button className="w-full" variant="outline" onClick={() => { setPayment(p => ({ ...p, amount: data?.invoice.amount_due || 0 })); setPayOpen(true); }}>
              <Wallet className="h-4 w-4 mr-1.5" /> Record Payment
            </Button>
          )}
        </div>
      </div>

      {/* Floating action bar */}
      {!locked && (
        <FloatingActionBar
          left={
            <>
              <span className="text-muted-foreground">Total</span>
              <span className="font-bold tabular-nums text-base">{fmtINR(totals.total_amount)}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">{items.length} item{items.length !== 1 ? 's' : ''}</span>
            </>
          }
          right={
            <>
              <Button variant="outline" size="sm" onClick={() => handleSave('draft')} disabled={save.isPending}>
                <Save className="h-4 w-4 mr-1.5" /> {isNew ? 'Save Draft' : 'Update'}
              </Button>
              <Button size="sm" onClick={() => handleSave(isNew ? 'sent' : (data?.invoice.status || 'sent'))} disabled={save.isPending}>
                <Send className="h-4 w-4 mr-1.5" /> {isNew ? 'Save & Send' : 'Save & Send'}
              </Button>
            </>
          }
        />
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

      <PrintPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={`Preview · ${printDocNumber}`}
        busy={busy}
        onPrint={handlePrint}
        onDownloadPdf={handleDownloadPdf}
        onEmail={handleEmail}
        onWhatsApp={handleWhatsApp}
      >
        <InvoicePrintFrame
          innerRef={printRef}
          data={{ ...header, invoice_number: data?.invoice.invoice_number, is_inter_state: isInterState, amount_paid: data?.invoice.amount_paid, amount_due: data?.invoice.amount_due }}
          items={items.map(it => ({ ...it, ...calcLine(it, isInterState) }))}
          totals={totals}
          brand={brandData}
        />
      </PrintPreviewModal>

      {/* Hidden print frame ensures @media print and PDF capture work without opening modal */}
      <div className="hidden print:block" aria-hidden>
        <InvoicePrintFrame
          data={{ ...header, invoice_number: data?.invoice.invoice_number, is_inter_state: isInterState, amount_paid: data?.invoice.amount_paid, amount_due: data?.invoice.amount_due }}
          items={items.map(it => ({ ...it, ...calcLine(it, isInterState) }))}
          totals={totals}
          brand={brandData}
        />
      </div>
    </div>
  );
}
