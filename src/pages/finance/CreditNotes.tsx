import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useCreditNotes, useSaveCreditNote, useDeleteCreditNote } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';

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
  const { data = [] } = useCreditNotes();
  const del = useDeleteCreditNote();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Credit Notes</h2>
        <Button onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Credit Note</Button>
      </div>
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead><TableHead>Total</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs">{c.credit_note_number}</TableCell>
                  <TableCell>{c.customer_name}</TableCell>
                  <TableCell>{c.issue_date}</TableCell>
                  <TableCell>{c.currency} {Number(c.total_amount).toFixed(2)}</TableCell>
                  <TableCell className="max-w-xs truncate">{c.reason}</TableCell>
                  <TableCell><Badge variant="secondary">{c.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => { setEdit(c); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && del.mutate(c.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No credit notes yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {open && <Editor open={open} onClose={() => setOpen(false)} initial={edit} />}
    </div>
  );
}
