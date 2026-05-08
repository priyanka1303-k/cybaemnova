import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { useSubscriptionPlans, useSaveSubscriptionPlan, useDeleteSubscriptionPlan, useSubscriptions, useSaveSubscription, useDeleteSubscription } from '@/hooks/useFinanceModules';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, addDays, addMonths, addWeeks } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const CYCLES = ['weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly', 'custom'];
const STATUS_COLORS: Record<string, string> = {
  trial: 'bg-blue-100 text-blue-700',
  active: 'bg-green-100 text-green-700',
  paused: 'bg-yellow-100 text-yellow-700',
  cancelled: 'bg-red-100 text-red-700',
  expired: 'bg-gray-100 text-gray-700',
};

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

function nextDate(start: Date, cycle: string): Date {
  switch (cycle) {
    case 'weekly': return addWeeks(start, 1);
    case 'monthly': return addMonths(start, 1);
    case 'quarterly': return addMonths(start, 3);
    case 'half_yearly': return addMonths(start, 6);
    case 'yearly': return addMonths(start, 12);
    default: return addDays(start, 30);
  }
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

export default function Subscriptions() {
  const [tab, setTab] = useState('subs');
  const [planOpen, setPlanOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<any>(null);
  const [editSub, setEditSub] = useState<any>(null);
  const { toast } = useToast();
  const [running, setRunning] = useState(false);

  const { data: plans = [] } = useSubscriptionPlans();
  const { data: subs = [] } = useSubscriptions();
  const delPlan = useDeleteSubscriptionPlan();
  const delSub = useDeleteSubscription();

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Subscription Billing</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={runNow} disabled={running}>
            {running ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
            Run Billing Now
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="subs">Subscriptions ({subs.length})</TabsTrigger>
          <TabsTrigger value="plans">Plans ({plans.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="subs">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Active Subscriptions</CardTitle>
              <Button onClick={() => { setEditSub(null); setSubOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Subscription</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Customer</TableHead><TableHead>Plan</TableHead><TableHead>Cycle</TableHead><TableHead>Amount</TableHead><TableHead>Next Billing</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {subs.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs">{s.subscription_number}</TableCell>
                      <TableCell>{s.customer_name}</TableCell>
                      <TableCell>{plans.find(p => p.id === s.plan_id)?.name || '—'}</TableCell>
                      <TableCell>{s.billing_cycle}</TableCell>
                      <TableCell>{s.currency} {(s.quantity * s.unit_price).toFixed(2)}</TableCell>
                      <TableCell>{s.next_billing_date}</TableCell>
                      <TableCell><Badge className={STATUS_COLORS[s.status]}>{s.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => { setEditSub(s); setSubOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && delSub.mutate(s.id)}><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {subs.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No subscriptions yet</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="plans">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Subscription Plans</CardTitle>
              <Button onClick={() => { setEditPlan(null); setPlanOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Plan</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Cycle</TableHead><TableHead>Price</TableHead><TableHead>Trial</TableHead><TableHead>Tax %</TableHead><TableHead>Active</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {plans.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.billing_cycle}</TableCell>
                      <TableCell>{p.currency} {Number(p.price).toFixed(2)}</TableCell>
                      <TableCell>{p.trial_days}d</TableCell>
                      <TableCell>{p.tax_rate}%</TableCell>
                      <TableCell>{p.is_active ? 'Yes' : 'No'}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => { setEditPlan(p); setPlanOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && delPlan.mutate(p.id)}><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {plans.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No plans yet</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {planOpen && <PlanEditor open={planOpen} onClose={() => setPlanOpen(false)} initial={editPlan} />}
      {subOpen && <SubEditor open={subOpen} onClose={() => setSubOpen(false)} plans={plans} initial={editSub} />}
    </div>
  );
}
