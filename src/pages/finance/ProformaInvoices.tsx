import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, FileText, CheckCircle2, ArrowRight, Wallet } from 'lucide-react';
import { useProformaInvoices, useSaveProforma, useDeleteProforma } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';

const STATUSES = ['draft', 'sent', 'accepted', 'converted', 'expired'];

function Editor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState<any>(initial || {
    proforma_number: `PI-${Date.now()}`,
    customer_name: '', customer_email: '', currency: 'INR',
    issue_date: today, status: 'draft',
    items: [], subtotal: 0, tax_amount: 0, total_amount: 0, advance_required: 0,
  });
  const save = useSaveProforma();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Proforma' : 'New Proforma Invoice'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Proforma #</Label><Input value={form.proforma_number} onChange={e => setForm({ ...form, proforma_number: e.target.value })} /></div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Customer Email</Label><Input value={form.customer_email || ''} onChange={e => setForm({ ...form, customer_email: e.target.value })} /></div>
          <div><Label>GSTIN</Label><Input value={form.customer_gstin || ''} onChange={e => setForm({ ...form, customer_gstin: e.target.value })} /></div>
          <div><Label>Currency</Label><Input value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
          <div><Label>Issue Date</Label><Input type="date" value={form.issue_date} onChange={e => setForm({ ...form, issue_date: e.target.value })} /></div>
          <div><Label>Valid Until</Label><Input type="date" value={form.valid_until || ''} onChange={e => setForm({ ...form, valid_until: e.target.value })} /></div>
          <div><Label>Subtotal</Label><Input type="number" value={form.subtotal} onChange={e => setForm({ ...form, subtotal: +e.target.value })} /></div>
          <div><Label>Tax Amount</Label><Input type="number" value={form.tax_amount} onChange={e => setForm({ ...form, tax_amount: +e.target.value })} /></div>
          <div><Label>Total Amount</Label><Input type="number" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: +e.target.value })} /></div>
          <div><Label>Advance Required</Label><Input type="number" value={form.advance_required} onChange={e => setForm({ ...form, advance_required: +e.target.value })} /></div>
          <div className="col-span-2"><Label>Billing Address</Label><Input value={form.billing_address || ''} onChange={e => setForm({ ...form, billing_address: e.target.value })} /></div>
          <div className="col-span-2"><Label>Notes</Label><Input value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ProformaInvoices() {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const { data = [], isLoading } = useProformaInvoices();
  const del = useDeleteProforma();
  const [chip, setChip] = useState('all');

  const stats = useMemo(() => {
    const total = data.reduce((s, p) => s + Number(p.total_amount || 0), 0);
    const advance = data.reduce((s, p) => s + Number(p.advance_required || 0), 0);
    const converted = data.filter(p => p.status === 'converted').length;
    return { total, advance, converted, count: data.length };
  }, [data]);

  const counts = useMemo(() => ({
    all: data.length,
    ...Object.fromEntries(STATUSES.map(s => [s, data.filter(d => d.status === s).length])),
  }), [data]);

  const filtered = chip === 'all' ? data : data.filter(d => d.status === chip);

  const columns: SmartColumn<any>[] = [
    { key: 'num', header: 'Number', cell: r => <span className="font-mono text-[13px] font-semibold">{r.proforma_number}</span> },
    { key: 'customer', header: 'Customer', cell: r => <span className="font-medium">{r.customer_name}</span> },
    { key: 'date', header: 'Date', cell: r => <span className="text-muted-foreground">{format(new Date(r.issue_date), 'dd MMM yyyy')}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: r => <span className="font-semibold tabular-nums">{r.currency} {Number(r.total_amount).toFixed(2)}</span> },
    { key: 'adv', header: 'Advance', align: 'right', cell: r => <span className="tabular-nums text-muted-foreground">{r.currency} {Number(r.advance_required).toFixed(2)}</span> },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEdit(r); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && del.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Proforma Invoices"
        subtitle="Quote-style documents requiring advance payment before fulfilment."
        actions={<Button className="h-9" onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1.5" /> New Proforma</Button>}
        kpis={
          <>
            <KPIWidget label="Total Value" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={FileText} accent="revenue" />
            <KPIWidget label="Advances Due" value={stats.advance} format={v => fmtINR(v, { compact: true })} icon={Wallet} accent="pending" />
            <KPIWidget label="Converted" value={stats.converted} format={v => v.toString()} icon={ArrowRight} accent="collected" />
            <KPIWidget label="Active" value={stats.count} format={v => v.toString()} icon={CheckCircle2} accent="ai" />
          </>
        }
      />
      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['proforma_number', 'customer_name'] as any}
        emptyTitle="No proforma invoices"
        emptyHint="Send a proforma to lock in advance payments."
        activeChip={chip}
        onChipChange={setChip}
        filterChips={[
          { label: 'All', value: 'all', count: counts.all },
          ...STATUSES.map(s => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: s, count: counts[s] || 0 })),
        ]}
      />
      {open && <Editor open={open} onClose={() => setOpen(false)} initial={edit} />}
    </div>
  );
}
