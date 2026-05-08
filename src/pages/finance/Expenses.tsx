import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Pencil, Trash2, CheckCircle } from 'lucide-react';
import { useExpenses, useSaveExpense, useDeleteExpense, useExpenseCategories, useSaveExpenseCategory, useDeleteExpenseCategory } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';

const STATUSES = ['pending', 'approved', 'rejected', 'paid'];

function ExpenseEditor({ open, onClose, initial, categories }: { open: boolean; onClose: () => void; initial?: any; categories: any[] }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState<any>(initial || {
    expense_number: `EXP-${Date.now()}`, vendor_name: '', description: '',
    expense_date: today, amount: 0, tax_amount: 0, total_amount: 0, currency: 'INR',
    payment_method: 'cash', status: 'pending',
  });
  const save = useSaveExpense();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Expense' : 'New Expense'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Expense #</Label><Input value={form.expense_number} onChange={e => setForm({ ...form, expense_number: e.target.value })} /></div>
          <div><Label>Date</Label><Input type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} /></div>
          <div><Label>Category</Label>
            <Select value={form.category_id || ''} onValueChange={v => setForm({ ...form, category_id: v })}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Vendor</Label><Input value={form.vendor_name || ''} onChange={e => setForm({ ...form, vendor_name: e.target.value })} /></div>
          <div><Label>Amount</Label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: +e.target.value, total_amount: +e.target.value + (form.tax_amount || 0) })} /></div>
          <div><Label>Tax</Label><Input type="number" value={form.tax_amount} onChange={e => setForm({ ...form, tax_amount: +e.target.value, total_amount: (form.amount || 0) + +e.target.value })} /></div>
          <div><Label>Total</Label><Input type="number" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: +e.target.value })} /></div>
          <div><Label>Currency</Label><Input value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
          <div><Label>Payment Method</Label>
            <Select value={form.payment_method} onValueChange={v => setForm({ ...form, payment_method: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{['cash', 'bank', 'card', 'upi', 'cheque'].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Reference #</Label><Input value={form.reference_number || ''} onChange={e => setForm({ ...form, reference_number: e.target.value })} /></div>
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

function CatEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const save = useSaveExpenseCategory();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>New Category</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><Label>Description</Label><Input value={desc} onChange={e => setDesc(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate({ name, description: desc, is_active: true }, { onSuccess: onClose })} disabled={!name || save.isPending}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Expenses() {
  const [tab, setTab] = useState('list');
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const { data: expenses = [] } = useExpenses();
  const { data: categories = [] } = useExpenseCategories();
  const del = useDeleteExpense();
  const save = useSaveExpense();
  const delCat = useDeleteExpenseCategory();

  const totalPending = expenses.filter((e: any) => e.status === 'pending').reduce((s, e: any) => s + Number(e.total_amount), 0);
  const totalApproved = expenses.filter((e: any) => ['approved', 'paid'].includes(e.status)).reduce((s, e: any) => s + Number(e.total_amount), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Expenses</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCatOpen(true)}><Plus className="h-4 w-4 mr-1" />Category</Button>
          <Button onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Expense</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Total Expenses</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{expenses.length}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Pending Approval</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-yellow-600">₹ {totalPending.toFixed(2)}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Approved/Paid</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">₹ {totalApproved.toFixed(2)}</div></CardContent></Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="list">Expenses</TabsTrigger><TabsTrigger value="cats">Categories</TabsTrigger></TabsList>
        <TabsContent value="list">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Date</TableHead><TableHead>Vendor</TableHead><TableHead>Category</TableHead><TableHead>Total</TableHead><TableHead>Method</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {expenses.map((e: any) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-mono text-xs">{e.expense_number}</TableCell>
                      <TableCell>{e.expense_date}</TableCell>
                      <TableCell>{e.vendor_name}</TableCell>
                      <TableCell>{categories.find((c: any) => c.id === e.category_id)?.name || '—'}</TableCell>
                      <TableCell>{e.currency} {Number(e.total_amount).toFixed(2)}</TableCell>
                      <TableCell>{e.payment_method}</TableCell>
                      <TableCell><Badge variant={e.status === 'paid' ? 'default' : 'secondary'}>{e.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        {e.status === 'pending' && <Button variant="ghost" size="icon" onClick={() => save.mutate({ ...e, status: 'approved' })} title="Approve"><CheckCircle className="h-4 w-4" /></Button>}
                        <Button variant="ghost" size="icon" onClick={() => { setEdit(e); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && del.mutate(e.id)}><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {expenses.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No expenses yet</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="cats">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Description</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {categories.map((c: any) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.description}</TableCell>
                      <TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && delCat.mutate(c.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                  {categories.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">No categories yet</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {open && <ExpenseEditor open={open} onClose={() => setOpen(false)} initial={edit} categories={categories} />}
      {catOpen && <CatEditor open={catOpen} onClose={() => setCatOpen(false)} />}
    </div>
  );
}
