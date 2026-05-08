import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Trash2, Plus, ArrowLeft, ShoppingCart, Search, Check } from 'lucide-react';
import { useFinanceQuotation, useSaveFinanceQuotation } from '@/hooks/useFinanceQuotations';
import { useClients } from '@/hooks/useClients';
import { calcDocTotals, calcLine, GST_RATES } from '@/lib/finance/gstCalc';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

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

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={() => navigate('/finance/quotations')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <div className="flex gap-2">
          {!isNew && (
            <Button variant="outline" onClick={convertToSO}>
              <ShoppingCart className="h-4 w-4 mr-2" /> Convert to Sales Order
            </Button>
          )}
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={save.isPending}>Save Draft</Button>
          <Button onClick={() => handleSave('sent')} disabled={save.isPending}>Save & Send</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Client Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Pull from Client</Label>
            <Popover open={clientPickerOpen} onOpenChange={setClientPickerOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    {header.client_id
                      ? clients.find(c => c.id === header.client_id)?.business_name || 'Select client'
                      : 'Search & pick a client to auto-fill details'}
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Business Name *</Label><Input value={header.business_name} onChange={e => setHeader({ ...header, business_name: e.target.value })} /></div>
            <div><Label>Contact Person</Label><Input value={header.contact_person} onChange={e => setHeader({ ...header, contact_person: e.target.value })} /></div>
            <div><Label>Email</Label><Input type="email" value={header.contact_email} onChange={e => setHeader({ ...header, contact_email: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={header.contact_phone} onChange={e => setHeader({ ...header, contact_phone: e.target.value })} /></div>
            <div className="md:col-span-2"><Label>Address</Label><Textarea rows={2} value={header.client_address} onChange={e => setHeader({ ...header, client_address: e.target.value })} /></div>
            <div><Label>Client GSTIN</Label><Input value={header.client_tax_id} onChange={e => setHeader({ ...header, client_tax_id: e.target.value.toUpperCase() })} placeholder="22AAAAA0000A1Z5" /></div>
            <div><Label>State / Country</Label><Input value={header.client_country} onChange={e => setHeader({ ...header, client_country: e.target.value })} /></div>
            <div><Label>Subject / Title</Label><Input value={header.title} onChange={e => setHeader({ ...header, title: e.target.value })} placeholder="e.g. Annual Maintenance Proposal" /></div>
            <div><Label>Valid Till</Label><Input type="date" value={header.valid_till} onChange={e => setHeader({ ...header, valid_till: e.target.value })} /></div>
            <div className="flex items-center gap-3 md:col-span-2 mt-2">
              <Switch checked={isInterState} onCheckedChange={setIsInterState} id="igst" />
              <Label htmlFor="igst">Inter-state supply (apply IGST instead of CGST + SGST)</Label>
            </div>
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
          <div><Label>Notes for Client</Label><Textarea rows={3} value={header.client_notes} onChange={e => setHeader({ ...header, client_notes: e.target.value })} /></div>
          <div><Label>Terms & Conditions</Label><Textarea rows={3} value={header.terms_conditions} onChange={e => setHeader({ ...header, terms_conditions: e.target.value })} /></div>
        </CardContent>
      </Card>
    </div>
  );
}
