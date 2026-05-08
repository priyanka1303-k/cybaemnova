import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Trash2, Plus, ArrowLeft, ShoppingCart, Search, Check, FileText, Send, Save, GripVertical } from 'lucide-react';
import { useFinanceQuotation, useSaveFinanceQuotation } from '@/hooks/useFinanceQuotations';
import { useClients } from '@/hooks/useClients';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import FloatingActionBar from '@/components/finance/ui/FloatingActionBar';
import StatusChip from '@/components/finance/ui/StatusChip';
import DocumentActionToolbar from '@/components/finance/ui/DocumentActionToolbar';
import PrintPreviewModal from '@/components/finance/ui/PrintPreviewModal';
import DocumentPrintFrame from '@/components/finance/print/DocumentPrintFrame';
import { useBrandForPrint, useDocumentPrint } from '@/hooks/useDocumentPrint';
import { useSoftDelete, useRestoreDocuments } from '@/hooks/useFinanceSoftDelete';
import { fmtINR } from '@/lib/finance/format';

interface QItem {
  position: number;
  item_name: string;
  description?: string;
  hsn_sac_code?: string;
  quantity: number;
  unit?: string;
  rate: number;
  discount_percent?: number;
  tax_rate?: number;
}

const blankItem = (pos: number): QItem => ({
  position: pos, item_name: '', hsn_sac_code: '', quantity: 1, unit: 'Nos',
  rate: 0, discount_percent: 0, tax_rate: 18,
});

export default function QuotationEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';
  const { data } = useFinanceQuotation(isNew ? undefined : id);
  const save = useSaveFinanceQuotation();
  const { clients } = useClients();
  const [clientPickerOpen, setClientPickerOpen] = useState(false);

  const [header, setHeader] = useState({
    client_id: '' as string | null,
    business_name: '', contact_person: '', contact_email: '', contact_phone: '',
    client_address: '', client_country: '', client_tax_id: '',
    title: '', subject: '',
    valid_till: '', client_notes: '', terms_conditions: '',
    status: 'draft' as string,
  });
  const [isInterState, setIsInterState] = useState(false);
  const [items, setItems] = useState<QItem[]>([blankItem(1)]);

  useEffect(() => {
    if (data) {
      setHeader({
        client_id: data.client_id || null,
        business_name: data.business_name || '',
        contact_person: data.contact_person || '',
        contact_email: data.contact_email || '',
        contact_phone: data.contact_phone || '',
        client_address: data.client_address || '',
        client_country: data.client_country || '',
        client_tax_id: data.client_tax_id || '',
        title: data.title || '',
        subject: data.subject || '',
        valid_till: data.valid_till || '',
        client_notes: data.client_notes || '',
        terms_conditions: data.terms_conditions || '',
        status: data.status || 'draft',
      });
      const lines: any[] = data.line_items || data.services || [];
      if (lines.length) {
        setItems(lines.map((l, idx) => ({
          position: idx + 1,
          item_name: l.item_name || l.name || l.description || 'Item',
          description: l.description,
          hsn_sac_code: l.hsn_sac_code || '',
          quantity: Number(l.quantity || l.qty || 1),
          unit: l.unit || 'Nos',
          rate: Number(l.rate || l.price || l.unit_price || 0),
          discount_percent: Number(l.discount_percent || 0),
          tax_rate: Number(l.tax_rate || 18),
        })));
      }
    }
  }, [data]);

  const pickClient = (clientId: string) => {
    const c = clients.find(x => x.id === clientId);
    if (!c) return;
    setHeader(h => ({
      ...h,
      client_id: c.id,
      business_name: c.business_name || '',
      contact_person: c.contact_person || '',
      contact_email: c.email || '',
      contact_phone: c.mobile || '',
      client_address: c.city || h.client_address,
    }));
    setClientPickerOpen(false);
    toast({ title: 'Client details loaded', description: c.business_name });
  };

  const totals = useMemo(() => calcDocTotals(items, isInterState), [items, isInterState]);

  const updateItem = (idx: number, patch: Partial<QItem>) => {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));
  };

  const handleSave = async (newStatus?: string) => {
    if (!header.business_name) {
      toast({ title: 'Client required', description: 'Pick a client or enter business name', variant: 'destructive' });
      return;
    }
    const computed = items.map(it => ({ ...it, ...calcLine(it, isInterState) }));
    const payload = {
      ...header,
      status: newStatus || header.status,
      line_items: computed,
      services: computed,
      amount: totals.subtotal,
      discount_amount: totals.discount_amount,
      tax_amount: totals.cgst_amount + totals.sgst_amount + totals.igst_amount,
      total_amount: totals.total_amount,
      currency: 'INR',
      valid_till: header.valid_till || null,
    };
    try {
      const newId = await save.mutateAsync({ id: isNew ? undefined : id, payload });
      toast({ title: 'Quotation saved' });
      navigate(`/finance/quotations/${newId}`);
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.message, variant: 'destructive' });
    }
  };

  const convertToSO = () => {
    if (id) navigate(`/finance/sales-orders/new?from_quotation=${id}`);
  };

  const isDeleted = !!(data as any)?.deleted_at;
  const docNumber = (data as any)?.quote_number || 'DRAFT';
  const brand = useBrandForPrint();
  const softDelete = useSoftDelete('quotations');
  const restore = useRestoreDocuments('quotations');
  const { printRef, previewOpen, setPreviewOpen, busy, handlers } = useDocumentPrint({
    docType: 'quotation', docId: isNew ? undefined : id, docNumber,
    recipientEmail: header.contact_email, totalLabel: fmtINR(totals.total_amount),
  });

  const handleSoftDelete = async () => {
    if (!id || isNew) return;
    const reason = window.prompt('Optional reason (kept for audit):') ?? undefined;
    await softDelete.mutateAsync({ ids: [id], reason });
    navigate('/finance/quotations');
  };
  const handleDuplicate = () => navigate('/finance/quotations/new');

  return (
    <div className="space-y-4 pb-24 screen-only">
      {/* Sticky header */}
      <div className="sticky top-0 z-20 -mx-4 md:-mx-6 px-4 md:px-6 py-3 bg-[hsl(var(--finance-glass))] backdrop-blur-xl border-b border-[hsl(var(--finance-glass-border))]">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" onClick={() => navigate('/finance/quotations')}>
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
            </Button>
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              <h1 className="text-base font-semibold truncate">
                {isNew ? 'New Quotation' : docNumber}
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
                onDuplicate={handleDuplicate}
                onSoftDelete={handleSoftDelete}
                onRestore={() => restore.mutate([id!])}
              />
            )}
            {!isNew && (
              <Button variant="outline" size="sm" onClick={convertToSO}>
                <ShoppingCart className="h-4 w-4 mr-1.5" /> Convert to SO
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        {/* Main pane */}
        <div className="space-y-4 min-w-0">
          <FinanceCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Bill To</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Pull a client from your CRM to auto-fill</p>
              </div>
            </div>

            <Popover open={clientPickerOpen} onOpenChange={setClientPickerOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="w-full justify-between h-11 bg-muted/30">
                  <span className="flex items-center gap-2 min-w-0 truncate">
                    <Search className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {header.client_id
                        ? clients.find(c => c.id === header.client_id)?.business_name || 'Select client'
                        : 'Search & pick a client to auto-fill'}
                    </span>
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[480px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search by name, email, phone..." />
                  <CommandList>
                    <CommandEmpty>No clients found.</CommandEmpty>
                    <CommandGroup>
                      {clients.slice(0, 50).map(c => (
                        <CommandItem
                          key={c.id}
                          value={`${c.business_name} ${c.contact_person || ''} ${c.email || ''} ${c.mobile || ''}`}
                          onSelect={() => pickClient(c.id)}
                        >
                          <Check className={cn('mr-2 h-4 w-4', header.client_id === c.id ? 'opacity-100' : 'opacity-0')} />
                          <div className="flex flex-col">
                            <span className="font-medium">{c.business_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {[c.contact_person, c.email, c.mobile].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><Label className="text-xs">Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
              <div><Label className="text-xs">Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
              <div><Label className="text-xs">Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
              <div><Label className="text-xs">Phone</Label><Input value={header.contact_phone} onChange={e => setHeader({ ...header, contact_phone: e.target.value })} /></div>
              <div className="md:col-span-2"><Label className="text-xs">Address</Label><Textarea rows={2} value={header.client_address} onChange={e => setHeader({ ...header, client_address: e.target.value })} /></div>
              <div><Label className="text-xs">Client GSTIN</Label><Input value={header.client_tax_id} onChange={e => setHeader({ ...header, client_tax_id: e.target.value.toUpperCase() })} placeholder="22AAAAA0000A1Z5" /></div>
              <div><Label className="text-xs">State / Country</Label><Input value={header.client_country} onChange={e => setHeader({ ...header, client_country: e.target.value })} /></div>
              <div><Label className="text-xs">Subject / Title</Label><Input value={header.title} onChange={e => setHeader({ ...header, title: e.target.value })} placeholder="e.g. Annual Maintenance Proposal" /></div>
              <div><Label className="text-xs">Valid Till</Label><Input type="date" value={header.valid_till} onChange={e => setHeader({ ...header, valid_till: e.target.value })} /></div>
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
            <div><Label className="text-xs">Notes for Client</Label><Textarea rows={4} value={header.client_notes} onChange={e => setHeader({ ...header, client_notes: e.target.value })} /></div>
            <div><Label className="text-xs">Terms & Conditions</Label><Textarea rows={4} value={header.terms_conditions} onChange={e => setHeader({ ...header, terms_conditions: e.target.value })} /></div>
          </FinanceCard>
        </div>

        {/* Sticky totals sidebar */}
        <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
          <FinanceCard className="p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Summary</h3>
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
                <span className="text-sm font-semibold">Grand Total</span>
                <span className="text-xl font-bold tabular-nums text-[hsl(var(--finance-revenue))]">{fmtINR(totals.total_amount)}</span>
              </div>
            </div>
          </FinanceCard>
        </div>
      </div>

      <FloatingActionBar
        left={<span className="text-muted-foreground">Total <span className="font-semibold text-foreground tabular-nums">{fmtINR(totals.total_amount)}</span></span>}
        right={<>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={save.isPending}>
            <Save className="h-4 w-4 mr-1.5" /> Save Draft
          </Button>
          <Button onClick={() => handleSave('sent')} disabled={save.isPending}>
            <Send className="h-4 w-4 mr-1.5" /> Save & Send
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
            doc_label: 'QUOTATION',
            doc_number: docNumber,
            doc_date: (data as any)?.created_at || (data as any)?.issue_date,
            validity_label: 'Valid Till', validity_value: header.valid_till || undefined,
            status: header.status,
            is_inter_state: isInterState,
            business_name: header.business_name,
            contact_person: header.contact_person, contact_email: header.contact_email,
            billing_address: header.client_address, client_gstin: header.client_tax_id,
            client_state: header.client_country,
            notes: header.client_notes, terms_conditions: header.terms_conditions,
          }}
          items={items.map(it => ({ ...it, ...calcLine(it as any, isInterState) }))}
          totals={totals}
          brand={brand}
        />
      </PrintPreviewModal>

      <div className="hidden print:block" aria-hidden>
        <DocumentPrintFrame
          header={{
            doc_label: 'QUOTATION',
            doc_number: docNumber,
            doc_date: (data as any)?.created_at,
            validity_label: 'Valid Till', validity_value: header.valid_till || undefined,
            status: header.status,
            is_inter_state: isInterState,
            business_name: header.business_name,
            contact_person: header.contact_person, contact_email: header.contact_email,
            billing_address: header.client_address, client_gstin: header.client_tax_id,
            client_state: header.client_country,
            notes: header.client_notes, terms_conditions: header.terms_conditions,
          }}
          items={items.map(it => ({ ...it, ...calcLine(it as any, isInterState) }))}
          totals={totals}
          brand={brand}
        />
      </div>
    </div>
  );
}
