import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, RotateCcw, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCreditNotes, useSaveCreditNote, useDeleteCreditNote } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';

const STATUSES = ['draft', 'issued', 'applied', 'cancelled'];

function Editor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState<any>(initial || {
    credit_note_number: `CN-${Date.now()}`, customer_name: '', reason: '',
    issue_date: today, amount: 0, tax_amount: 0, total_amount: 0, currency: 'INR', status: 'issued',
  });
  const save = useSaveCreditNote();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Credit Note' : 'New Credit Note'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>CN #</Label><Input value={form.credit_note_number} onChange={e => setForm({ ...form, credit_note_number: e.target.value })} /></div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="col-span-2"><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Issue Date</Label><Input type="date" value={form.issue_date} onChange={e => setForm({ ...form, issue_date: e.target.value })} /></div>
          <div><Label>Currency</Label><Input value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
          <div><Label>Amount</Label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: +e.target.value })} /></div>
          <div><Label>Tax Amount</Label><Input type="number" value={form.tax_amount} onChange={e => setForm({ ...form, tax_amount: +e.target.value })} /></div>
          <div className="col-span-2"><Label>Total</Label><Input type="number" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: +e.target.value })} /></div>
          <div className="col-span-2"><Label>Reason</Label><Input value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
          <div className="col-span-2"><Label>Linked Invoice ID (optional)</Label><Input value={form.invoice_id || ''} onChange={e => setForm({ ...form, invoice_id: e.target.value || null })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CreditNotes() {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const { data = [], isLoading } = useCreditNotes();
  const del = useDeleteCreditNote();
  const [chip, setChip] = useState('all');

  const stats = useMemo(() => {
    const total = data.reduce((s, c) => s + Number(c.total_amount || 0), 0);
    const applied = data.filter(c => c.status === 'applied').reduce((s, c) => s + Number(c.total_amount), 0);
    const issued = data.filter(c => c.status === 'issued').length;
    return { total, applied, issued, count: data.length };
  }, [data]);

  const counts = useMemo(() => ({
    all: data.length,
    ...Object.fromEntries(STATUSES.map(s => [s, data.filter(d => d.status === s).length])),
  }), [data]);

  const filtered = chip === 'all' ? data : data.filter(d => d.status === chip);

  const columns: SmartColumn<any>[] = [
    { key: 'num', header: 'Number', cell: r => <span className="font-mono text-[13px] font-semibold">{r.credit_note_number}</span> },
    { key: 'customer', header: 'Customer', cell: r => <span className="font-medium">{r.customer_name}</span> },
    { key: 'date', header: 'Date', cell: r => <span className="text-muted-foreground">{format(new Date(r.issue_date), 'dd MMM yyyy')}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: r => <span className="font-semibold tabular-nums text-[hsl(var(--finance-overdue))]">−{r.currency} {Number(r.total_amount).toFixed(2)}</span> },
    { key: 'reason', header: 'Reason', cell: r => <span className="text-sm text-muted-foreground max-w-xs truncate block">{r.reason || '—'}</span> },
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
        title="Credit Notes"
        subtitle="Returns, refunds and adjustments against issued invoices."
        actions={<Button className="h-9" onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1.5" /> New Credit Note</Button>}
        kpis={
          <>
            <KPIWidget label="Credit Issued" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={RotateCcw} accent="overdue" />
            <KPIWidget label="Applied" value={stats.applied} format={v => fmtINR(v, { compact: true })} icon={CheckCircle2} accent="collected" />
            <KPIWidget label="Pending" value={stats.issued} format={v => v.toString()} icon={AlertCircle} accent="pending" />
            <KPIWidget label="Total Notes" value={stats.count} format={v => v.toString()} icon={FileText} accent="ai" />
          </>
        }
      />
      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['credit_note_number', 'customer_name', 'reason'] as any}
        emptyTitle="No credit notes"
        emptyHint="Issue a credit note to refund or adjust an invoice."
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
