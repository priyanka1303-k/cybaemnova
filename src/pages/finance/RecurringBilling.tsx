import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, RefreshCw, Loader2, Play, Pause, Repeat, Calendar, Zap, CheckCircle2 } from 'lucide-react';
import { useRecurringSchedules, useSaveRecurringSchedule, useDeleteRecurringSchedule } from '@/hooks/useFinanceModules';
import { format, differenceInDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';
import DocumentPreviewAction from '@/components/finance/print/DocumentPreviewAction';

const CYCLES = ['weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly'];

function recurringToPrintProps(r: any) {
  const td = (r.template_data || {}) as any;
  const lineItems = Array.isArray(td.items) && td.items.length
    ? td.items.map((i: any) => ({
        item_name: i.item_name || i.name || 'Item',
        description: i.description,
        hsn_sac_code: i.hsn_sac_code,
        quantity: Number(i.quantity ?? 1),
        unit: i.unit,
        rate: Number(i.rate ?? i.unit_price ?? 0),
        tax_rate: Number(i.tax_rate ?? 0),
        total: Number(i.total ?? i.amount ?? 0),
      }))
    : [{
        item_name: r.name || 'Recurring charge',
        quantity: 1,
        rate: Number(r.amount || 0),
        tax_rate: 0,
        total: Number(r.amount || 0),
      }];
  return {
    docType: 'recurring_schedule',
    docId: r.id,
    docNumber: r.name,
    recipientEmail: r.customer_email,
    totalLabel: `${td.currency || 'INR'} ${Number(r.amount || 0).toFixed(2)}`,
    items: lineItems,
    header: {
      doc_label: 'RECURRING SCHEDULE',
      doc_number: r.name,
      doc_date: r.start_date,
      validity_label: 'Next Run',
      validity_value: r.next_run_date,
      status: r.status,
      business_name: r.customer_name,
      contact_email: r.customer_email,
      billing_address: r.billing_address,
      client_gstin: r.customer_gstin,
      is_inter_state: false,
      notes: td.notes,
      terms_conditions: td.terms,
    },
    totals: {
      subtotal: Number(r.amount || 0),
      discount_amount: 0,
      taxable_amount: Number(r.amount || 0),
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      total_amount: Number(r.amount || 0),
    },
  };
}

function ScheduleEditor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState<any>(initial || {
    name: '', customer_name: '', customer_email: '', amount: 0,
    billing_cycle: 'monthly', start_date: today, next_run_date: today,
    status: 'active', template_data: { items: [], notes: '', terms: '', currency: 'INR' },
  });
  const save = useSaveRecurringSchedule();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Schedule' : 'New Recurring Schedule'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Schedule Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Acme Corp Monthly Retainer" /></div>
          <div><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Customer Email</Label><Input value={form.customer_email || ''} onChange={e => setForm({ ...form, customer_email: e.target.value })} /></div>
          <div><Label>GSTIN</Label><Input value={form.customer_gstin || ''} onChange={e => setForm({ ...form, customer_gstin: e.target.value })} /></div>
          <div><Label>Amount per Invoice</Label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: +e.target.value })} /></div>
          <div><Label>Billing Cycle</Label>
            <Select value={form.billing_cycle} onValueChange={v => setForm({ ...form, billing_cycle: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CYCLES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{['active', 'paused', 'completed'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value, next_run_date: e.target.value })} /></div>
          <div><Label>Next Run</Label><Input type="date" value={form.next_run_date} onChange={e => setForm({ ...form, next_run_date: e.target.value })} /></div>
          <div><Label>End Date (optional)</Label><Input type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
          <div><Label>Max Occurrences</Label><Input type="number" value={form.occurrences_limit || ''} onChange={e => setForm({ ...form, occurrences_limit: e.target.value ? +e.target.value : null })} /></div>
          <div className="col-span-2"><Label>Billing Address</Label><Input value={form.billing_address || ''} onChange={e => setForm({ ...form, billing_address: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function RecurringBilling() {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [chip, setChip] = useState('all');
  const { data = [], isLoading } = useRecurringSchedules();
  const save = useSaveRecurringSchedule();
  const del = useDeleteRecurringSchedule();
  const { toast } = useToast();

  const togglePause = (s: any) => save.mutate({ ...s, status: s.status === 'active' ? 'paused' : 'active' });

  const stats = useMemo(() => {
    const active = data.filter((s: any) => s.status === 'active');
    const totalRecurring = active.reduce((sum: number, s: any) => sum + Number(s.amount), 0);
    const dueIn7 = active.filter((s: any) => {
      const days = differenceInDays(new Date(s.next_run_date), new Date());
      return days >= 0 && days <= 7;
    }).length;
    return { totalRecurring, active: active.length, dueIn7, total: data.length };
  }, [data]);

  const counts = useMemo(() => ({
    all: data.length,
    active: data.filter((d: any) => d.status === 'active').length,
    paused: data.filter((d: any) => d.status === 'paused').length,
    completed: data.filter((d: any) => d.status === 'completed').length,
  }), [data]);

  const filtered = chip === 'all' ? data : data.filter((d: any) => d.status === chip);

  const runNow = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke('billing-recurring-run', { body: {} });
      if (error) throw error;
      toast({ title: 'Run complete', description: `Generated ${data?.generated || 0} invoices` });
    } catch (e: any) {
      toast({ title: 'Run failed', description: e.message, variant: 'destructive' });
    } finally { setRunning(false); }
  };

  const columns: SmartColumn<any>[] = [
    { key: 'name', header: 'Schedule', cell: r => (
      <div>
        <div className="font-semibold">{r.name}</div>
        <div className="text-xs text-muted-foreground">{r.customer_name}</div>
      </div>
    )},
    { key: 'cycle', header: 'Cycle', cell: r => <span className="capitalize text-sm">{r.billing_cycle?.replace('_', ' ')}</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.amount)}</span> },
    { key: 'next', header: 'Next Run', cell: r => {
      const days = differenceInDays(new Date(r.next_run_date), new Date());
      return (
        <div>
          <div className="font-medium">{format(new Date(r.next_run_date), 'dd MMM yyyy')}</div>
          {r.status === 'active' && (
            <div className={`text-[11px] mt-0.5 font-medium ${days <= 0 ? 'text-[hsl(var(--finance-overdue))]' : days <= 3 ? 'text-[hsl(var(--finance-pending))]' : 'text-muted-foreground'}`}>
              {days <= 0 ? 'Due now' : `in ${days} day${days !== 1 ? 's' : ''}`}
            </div>
          )}
        </div>
      );
    }},
    { key: 'done', header: 'Generated', cell: r => <span className="text-muted-foreground tabular-nums">{r.occurrences_done || 0}{r.occurrences_limit ? ` / ${r.occurrences_limit}` : ''}</span> },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
        <DocumentPreviewAction {...recurringToPrintProps(r)} />
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => togglePause(r)} title={r.status === 'active' ? 'Pause' : 'Resume'}>
          {r.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEdit(r); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && del.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recurring Billing"
        subtitle="Automate invoice generation on a fixed cadence."
        actions={
          <>
            <Button variant="outline" className="h-9" onClick={runNow} disabled={running}>
              {running ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
              Run Now
            </Button>
            <Button className="h-9" onClick={() => { setEdit(null); setOpen(true); }}>
              <Plus className="h-4 w-4 mr-1.5" /> New Schedule
            </Button>
          </>
        }
        kpis={
          <>
            <KPIWidget label="Recurring Revenue" value={stats.totalRecurring} format={v => fmtINR(v, { compact: true })} icon={Repeat} accent="revenue" />
            <KPIWidget label="Active Schedules" value={stats.active} format={v => v.toString()} icon={Zap} accent="collected" />
            <KPIWidget label="Due in 7 Days" value={stats.dueIn7} format={v => v.toString()} icon={Calendar} accent="pending" />
            <KPIWidget label="Total" value={stats.total} format={v => v.toString()} icon={CheckCircle2} accent="ai" />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['name', 'customer_name'] as any}
        emptyTitle="No recurring schedules"
        emptyHint="Set up a schedule to auto-generate invoices on cadence."
        activeChip={chip}
        onChipChange={setChip}
        filterChips={[
          { label: 'All', value: 'all', count: counts.all },
          { label: 'Active', value: 'active', count: counts.active },
          { label: 'Paused', value: 'paused', count: counts.paused },
          { label: 'Completed', value: 'completed', count: counts.completed },
        ]}
      />

      {open && <ScheduleEditor open={open} onClose={() => setOpen(false)} initial={edit} />}
    </div>
  );
}
