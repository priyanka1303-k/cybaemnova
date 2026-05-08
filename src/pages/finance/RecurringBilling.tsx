import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, RefreshCw, Loader2, Play, Pause } from 'lucide-react';
import { useRecurringSchedules, useSaveRecurringSchedule, useDeleteRecurringSchedule } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const CYCLES = ['weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly'];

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
  const { data = [] } = useRecurringSchedules();
  const save = useSaveRecurringSchedule();
  const del = useDeleteRecurringSchedule();
  const { toast } = useToast();

  const togglePause = (s: any) => save.mutate({ ...s, status: s.status === 'active' ? 'paused' : 'active' });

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Recurring Billing</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={runNow} disabled={running}>
            {running ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
            Run Now
          </Button>
          <Button onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Schedule</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Schedules ({data.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Customer</TableHead><TableHead>Cycle</TableHead><TableHead>Amount</TableHead><TableHead>Next Run</TableHead><TableHead>Done</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.customer_name}</TableCell>
                  <TableCell>{s.billing_cycle}</TableCell>
                  <TableCell>₹ {Number(s.amount).toFixed(2)}</TableCell>
                  <TableCell>{s.next_run_date}</TableCell>
                  <TableCell>{s.occurrences_done}{s.occurrences_limit ? ` / ${s.occurrences_limit}` : ''}</TableCell>
                  <TableCell><Badge variant={s.status === 'active' ? 'default' : 'secondary'}>{s.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => togglePause(s)} title={s.status === 'active' ? 'Pause' : 'Resume'}>
                      {s.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { setEdit(s); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && del.mutate(s.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No recurring schedules yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {open && <ScheduleEditor open={open} onClose={() => setOpen(false)} initial={edit} />}
    </div>
  );
}
