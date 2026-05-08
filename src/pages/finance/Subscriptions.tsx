import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, RefreshCw, Loader2, Users, TrendingUp, Calendar, Repeat } from 'lucide-react';
import { useSubscriptionPlans, useSaveSubscriptionPlan, useDeleteSubscriptionPlan, useSubscriptions, useSaveSubscription, useDeleteSubscription } from '@/hooks/useFinanceModules';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';
import DocumentPreviewAction from '@/components/finance/print/DocumentPreviewAction';

const CYCLES = ['weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly', 'custom'];

function subToPrintProps(r: any, plan?: any) {
  const qty = Number(r.quantity || 1);
  const rate = Number(r.unit_price || 0);
  const subtotal = qty * rate;
  const taxRate = Number(plan?.tax_rate ?? 0);
  const tax = subtotal * (taxRate / 100);
  return {
    docType: 'subscription',
    docId: r.id,
    docNumber: r.subscription_number,
    recipientEmail: r.customer_email,
    totalLabel: `${r.currency || 'INR'} ${(subtotal + tax).toFixed(2)}`,
    items: [{
      item_name: plan?.name || 'Subscription',
      description: plan?.description,
      hsn_sac_code: plan?.hsn_sac_code,
      quantity: qty,
      unit: 'cycle',
      rate,
      tax_rate: taxRate,
      total: subtotal,
    }],
    header: {
      doc_label: 'SUBSCRIPTION',
      doc_number: r.subscription_number,
      doc_date: r.start_date,
      validity_label: 'Next Billing',
      validity_value: r.next_billing_date,
      status: r.status,
      business_name: r.customer_name,
      contact_email: r.customer_email,
      client_gstin: r.customer_gstin,
      is_inter_state: false,
      notes: `Billing cycle: ${(r.billing_cycle || '').replace('_', ' ')}`,
    },
    totals: {
      subtotal,
      discount_amount: 0,
      taxable_amount: subtotal,
      cgst_amount: tax / 2,
      sgst_amount: tax / 2,
      igst_amount: 0,
      total_amount: subtotal + tax,
    },
  };
}

function PlanEditor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const [form, setForm] = useState<any>(initial || { name: '', price: 0, billing_cycle: 'monthly', currency: 'INR', trial_days: 0, tax_rate: 18, is_active: true });
  const save = useSaveSubscriptionPlan();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Plan' : 'New Plan'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Price</Label><Input type="number" value={form.price} onChange={e => setForm({ ...form, price: +e.target.value })} /></div>
          <div><Label>Currency</Label><Input value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
          <div><Label>Billing Cycle</Label>
            <Select value={form.billing_cycle} onValueChange={v => setForm({ ...form, billing_cycle: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CYCLES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Trial Days</Label><Input type="number" value={form.trial_days} onChange={e => setForm({ ...form, trial_days: +e.target.value })} /></div>
          <div><Label>Tax Rate %</Label><Input type="number" value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: +e.target.value })} /></div>
          <div><Label>HSN/SAC</Label><Input value={form.hsn_sac_code || ''} onChange={e => setForm({ ...form, hsn_sac_code: e.target.value })} /></div>
          <div className="col-span-2"><Label>Description</Label><Input value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SubEditor({ open, onClose, plans, initial }: { open: boolean; onClose: () => void; plans: any[]; initial?: any }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState<any>(initial || {
    subscription_number: `SUB-${Date.now()}`,
    customer_name: '', customer_email: '', plan_id: '',
    quantity: 1, unit_price: 0, currency: 'INR', billing_cycle: 'monthly',
    status: 'active', start_date: today, next_billing_date: today,
  });
  const save = useSaveSubscription();
  const onPlan = (id: string) => {
    const p = plans.find(x => x.id === id);
    setForm({ ...form, plan_id: id, unit_price: p?.price ?? form.unit_price, billing_cycle: p?.billing_cycle ?? form.billing_cycle, currency: p?.currency ?? form.currency });
  };
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Subscription' : 'New Subscription'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Subscription #</Label><Input value={form.subscription_number} onChange={e => setForm({ ...form, subscription_number: e.target.value })} /></div>
          <div><Label>Plan</Label>
            <Select value={form.plan_id || ''} onValueChange={onPlan}>
              <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
              <SelectContent>{plans.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Customer Name</Label><Input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} /></div>
          <div><Label>Customer Email</Label><Input value={form.customer_email || ''} onChange={e => setForm({ ...form, customer_email: e.target.value })} /></div>
          <div><Label>GSTIN</Label><Input value={form.customer_gstin || ''} onChange={e => setForm({ ...form, customer_gstin: e.target.value })} /></div>
          <div><Label>Quantity</Label><Input type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: +e.target.value })} /></div>
          <div><Label>Unit Price</Label><Input type="number" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: +e.target.value })} /></div>
          <div><Label>Billing Cycle</Label>
            <Select value={form.billing_cycle} onValueChange={v => setForm({ ...form, billing_cycle: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CYCLES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{['trial', 'active', 'paused', 'cancelled', 'expired'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value, next_billing_date: e.target.value })} /></div>
          <div><Label>Next Billing</Label><Input type="date" value={form.next_billing_date} onChange={e => setForm({ ...form, next_billing_date: e.target.value })} /></div>
          <div><Label>End Date</Label><Input type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const cycleToMonths = (c: string) => ({ weekly: 0.25, monthly: 1, quarterly: 3, half_yearly: 6, yearly: 12 } as any)[c] ?? 1;

export default function Subscriptions() {
  const [tab, setTab] = useState('subs');
  const [planOpen, setPlanOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<any>(null);
  const [editSub, setEditSub] = useState<any>(null);
  const [chip, setChip] = useState('all');
  const { toast } = useToast();
  const [running, setRunning] = useState(false);

  const { data: plans = [], isLoading: pLoading } = useSubscriptionPlans();
  const { data: subs = [], isLoading: sLoading } = useSubscriptions();
  const delPlan = useDeleteSubscriptionPlan();
  const delSub = useDeleteSubscription();

  const stats = useMemo(() => {
    const active = subs.filter((s: any) => s.status === 'active');
    const mrr = active.reduce((sum: number, s: any) => {
      const months = cycleToMonths(s.billing_cycle);
      return sum + (Number(s.unit_price) * Number(s.quantity)) / months;
    }, 0);
    const arr = mrr * 12;
    const churned = subs.filter((s: any) => s.status === 'cancelled').length;
    const churnRate = subs.length ? (churned / subs.length) * 100 : 0;
    return { mrr, arr, active: active.length, churnRate };
  }, [subs]);

  const counts = useMemo(() => ({
    all: subs.length,
    active: subs.filter((s: any) => s.status === 'active').length,
    trial: subs.filter((s: any) => s.status === 'trial').length,
    paused: subs.filter((s: any) => s.status === 'paused').length,
    cancelled: subs.filter((s: any) => s.status === 'cancelled').length,
  }), [subs]);

  const filteredSubs = chip === 'all' ? subs : subs.filter((s: any) => s.status === chip);

  const runNow = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke('billing-recurring-run', { body: {} });
      if (error) throw error;
      toast({ title: 'Billing run complete', description: `Processed: ${data?.generated || 0} invoices` });
    } catch (e: any) {
      toast({ title: 'Run failed', description: e.message, variant: 'destructive' });
    } finally { setRunning(false); }
  };

  const subColumns: SmartColumn<any>[] = [
    { key: 'num', header: 'Subscription', cell: r => (
      <div>
        <div className="font-mono text-[13px] font-semibold">{r.subscription_number}</div>
        <div className="text-[11px] text-muted-foreground">{plans.find((p: any) => p.id === r.plan_id)?.name || '—'}</div>
      </div>
    )},
    { key: 'customer', header: 'Customer', cell: r => (
      <div>
        <div className="font-medium">{r.customer_name}</div>
        {r.customer_email && <div className="text-xs text-muted-foreground">{r.customer_email}</div>}
      </div>
    )},
    { key: 'cycle', header: 'Cycle', cell: r => <span className="capitalize text-sm">{r.billing_cycle?.replace('_', ' ')}</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: r => <span className="font-semibold tabular-nums">{r.currency} {(Number(r.quantity) * Number(r.unit_price)).toFixed(2)}</span> },
    { key: 'next', header: 'Next Billing', cell: r => <span className="text-muted-foreground">{r.next_billing_date ? format(new Date(r.next_billing_date), 'dd MMM yyyy') : '—'}</span> },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
        <DocumentPreviewAction {...subToPrintProps(r, plans.find((p: any) => p.id === r.plan_id))} />
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditSub(r); setSubOpen(true); }}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && delSub.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  const planColumns: SmartColumn<any>[] = [
    { key: 'name', header: 'Plan', cell: r => <span className="font-semibold">{r.name}</span> },
    { key: 'cycle', header: 'Cycle', cell: r => <span className="capitalize text-sm">{r.billing_cycle?.replace('_', ' ')}</span> },
    { key: 'price', header: 'Price', align: 'right', cell: r => <span className="font-semibold tabular-nums">{r.currency} {Number(r.price).toFixed(2)}</span> },
    { key: 'trial', header: 'Trial', cell: r => <span className="text-muted-foreground">{r.trial_days}d</span> },
    { key: 'tax', header: 'Tax', cell: r => <span className="text-muted-foreground">{r.tax_rate}%</span> },
    { key: 'active', header: 'Status', cell: r => <StatusChip status={r.is_active ? 'active' : 'paused'} /> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditPlan(r); setPlanOpen(true); }}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && delPlan.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscriptions"
        subtitle="Recurring revenue with MRR, ARR and churn metrics."
        actions={
          <>
            <Button variant="outline" className="h-9" onClick={runNow} disabled={running}>
              {running ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
              Run Billing
            </Button>
            <Button className="h-9" onClick={() => { setEditSub(null); setSubOpen(true); }}>
              <Plus className="h-4 w-4 mr-1.5" /> New Subscription
            </Button>
          </>
        }
        kpis={
          <>
            <KPIWidget label="MRR" value={stats.mrr} format={v => fmtINR(v, { compact: true })} icon={Repeat} accent="revenue" />
            <KPIWidget label="ARR" value={stats.arr} format={v => fmtINR(v, { compact: true })} icon={TrendingUp} accent="collected" />
            <KPIWidget label="Active" value={stats.active} format={v => v.toString()} icon={Users} accent="ai" />
            <KPIWidget label="Churn Rate" value={stats.churnRate} format={v => `${v.toFixed(1)}%`} icon={Calendar} accent="overdue" />
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="subs">Subscriptions ({subs.length})</TabsTrigger>
          <TabsTrigger value="plans">Plans ({plans.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="subs" className="mt-4">
          <SmartTable
            rows={filteredSubs}
            loading={sLoading}
            rowKey={(r: any) => r.id}
            columns={subColumns}
            searchKeys={['subscription_number', 'customer_name', 'customer_email'] as any}
            emptyTitle="No subscriptions yet"
            emptyHint="Create your first subscription to start recurring billing."
            activeChip={chip}
            onChipChange={setChip}
            filterChips={[
              { label: 'All', value: 'all', count: counts.all },
              { label: 'Active', value: 'active', count: counts.active },
              { label: 'Trial', value: 'trial', count: counts.trial },
              { label: 'Paused', value: 'paused', count: counts.paused },
              { label: 'Cancelled', value: 'cancelled', count: counts.cancelled },
            ]}
          />
        </TabsContent>
        <TabsContent value="plans" className="mt-4">
          <SmartTable
            rows={plans}
            loading={pLoading}
            rowKey={(r: any) => r.id}
            columns={planColumns}
            searchKeys={['name'] as any}
            emptyTitle="No plans yet"
            emptyHint="Define a subscription plan to assign to customers."
            toolbarRight={
              <Button size="sm" className="h-9" onClick={() => { setEditPlan(null); setPlanOpen(true); }}>
                <Plus className="h-4 w-4 mr-1.5" /> New Plan
              </Button>
            }
          />
        </TabsContent>
      </Tabs>

      {planOpen && <PlanEditor open={planOpen} onClose={() => setPlanOpen(false)} initial={editPlan} />}
      {subOpen && <SubEditor open={subOpen} onClose={() => setSubOpen(false)} plans={plans} initial={editSub} />}
    </div>
  );
}
