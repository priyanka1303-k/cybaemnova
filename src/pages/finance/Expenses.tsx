import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Pencil, Trash2, CheckCircle, Receipt, Wallet, Clock, AlertTriangle } from 'lucide-react';
import { useExpenses, useSaveExpense, useDeleteExpense, useExpenseCategories, useSaveExpenseCategory, useDeleteExpenseCategory } from '@/hooks/useFinanceModules';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import { fmtINR } from '@/lib/finance/format';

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
  const [chip, setChip] = useState('all');
  const { data: expenses = [], isLoading } = useExpenses();
  const { data: categories = [] } = useExpenseCategories();
  const del = useDeleteExpense();
  const save = useSaveExpense();
  const delCat = useDeleteExpenseCategory();

  const stats = useMemo(() => {
    const total = expenses.reduce((s: number, e: any) => s + Number(e.total_amount), 0);
    const pending = expenses.filter((e: any) => e.status === 'pending').reduce((s: number, e: any) => s + Number(e.total_amount), 0);
    const paid = expenses.filter((e: any) => e.status === 'paid').reduce((s: number, e: any) => s + Number(e.total_amount), 0);
    const rejected = expenses.filter((e: any) => e.status === 'rejected').length;
    return { total, pending, paid, rejected };
  }, [expenses]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e: any) => {
      const cat = categories.find((c: any) => c.id === e.category_id)?.name || 'Uncategorized';
      map.set(cat, (map.get(cat) || 0) + Number(e.total_amount));
    });
    const arr = Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    const max = Math.max(...arr.map(a => a.value), 1);
    return arr.slice(0, 6).map(a => ({ ...a, pct: (a.value / max) * 100 }));
  }, [expenses, categories]);

  const counts = useMemo(() => ({
    all: expenses.length,
    ...Object.fromEntries(STATUSES.map(s => [s, expenses.filter((e: any) => e.status === s).length])),
  }), [expenses]);

  const filtered = chip === 'all' ? expenses : expenses.filter((e: any) => e.status === chip);

  const columns: SmartColumn<any>[] = [
    { key: 'num', header: 'Expense', cell: r => <span className="font-mono text-[13px] font-semibold">{r.expense_number}</span> },
    { key: 'date', header: 'Date', cell: r => <span className="text-muted-foreground">{format(new Date(r.expense_date), 'dd MMM yyyy')}</span> },
    { key: 'vendor', header: 'Vendor', cell: r => <span className="font-medium">{r.vendor_name || '—'}</span> },
    { key: 'cat', header: 'Category', cell: r => <span className="text-sm">{categories.find((c: any) => c.id === r.category_id)?.name || '—'}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: r => <span className="font-semibold tabular-nums">{r.currency} {Number(r.total_amount).toFixed(2)}</span> },
    { key: 'method', header: 'Method', cell: r => <span className="capitalize text-sm text-muted-foreground">{r.payment_method}</span> },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
        {r.status === 'pending' && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => save.mutate({ ...r, status: 'approved' })} title="Approve"><CheckCircle className="h-4 w-4 text-[hsl(var(--finance-collected))]" /></Button>}
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEdit(r); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && del.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  const catColumns: SmartColumn<any>[] = [
    { key: 'name', header: 'Name', cell: r => <span className="font-semibold">{r.name}</span> },
    { key: 'desc', header: 'Description', cell: r => <span className="text-muted-foreground">{r.description || '—'}</span> },
    { key: 'act', header: '', align: 'right', cell: r => (
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirm('Delete?') && delCat.mutate(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        subtitle="Track vendor spend, approvals and payment methods."
        actions={
          <>
            <Button variant="outline" className="h-9" onClick={() => setCatOpen(true)}><Plus className="h-4 w-4 mr-1.5" /> Category</Button>
            <Button className="h-9" onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1.5" /> New Expense</Button>
          </>
        }
        kpis={
          <>
            <KPIWidget label="Total Spend" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={Receipt} accent="revenue" />
            <KPIWidget label="Paid" value={stats.paid} format={v => fmtINR(v, { compact: true })} icon={Wallet} accent="collected" />
            <KPIWidget label="Pending Approval" value={stats.pending} format={v => fmtINR(v, { compact: true })} icon={Clock} accent="pending" />
            <KPIWidget label="Rejected" value={stats.rejected} format={v => v.toString()} icon={AlertTriangle} accent="overdue" />
          </>
        }
      />

      {byCategory.length > 0 && (
        <FinanceCard className="p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Spend by Category</h3>
          <div className="space-y-3">
            {byCategory.map(c => (
              <div key={c.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{c.name}</span>
                  <span className="tabular-nums text-muted-foreground">{fmtINR(c.value)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${c.pct}%`, background: 'var(--gradient-finance-revenue)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </FinanceCard>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="list">Expenses ({expenses.length})</TabsTrigger>
          <TabsTrigger value="cats">Categories ({categories.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="mt-4">
          <SmartTable
            rows={filtered}
            loading={isLoading}
            rowKey={(r: any) => r.id}
            columns={columns}
            searchKeys={['expense_number', 'vendor_name', 'description'] as any}
            emptyTitle="No expenses recorded"
            emptyHint="Log a vendor expense to start tracking spend."
            activeChip={chip}
            onChipChange={setChip}
            filterChips={[
              { label: 'All', value: 'all', count: counts.all },
              ...STATUSES.map(s => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: s, count: counts[s] || 0 })),
            ]}
          />
        </TabsContent>
        <TabsContent value="cats" className="mt-4">
          <SmartTable
            rows={categories}
            rowKey={(r: any) => r.id}
            columns={catColumns}
            searchKeys={['name'] as any}
            emptyTitle="No categories"
            emptyHint="Create categories to classify your expenses."
          />
        </TabsContent>
      </Tabs>

      {open && <ExpenseEditor open={open} onClose={() => setOpen(false)} initial={edit} categories={categories} />}
      {catOpen && <CatEditor open={catOpen} onClose={() => setCatOpen(false)} />}
    </div>
  );
}
