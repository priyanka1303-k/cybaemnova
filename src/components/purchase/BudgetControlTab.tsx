import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Wallet, AlertTriangle, TrendingUp, Edit2 } from 'lucide-react';
import { useDepartmentBudgets, DepartmentBudget } from '@/hooks/useDepartmentBudgets';
import { cn } from '@/lib/utils';

const BudgetControlTab: React.FC = () => {
  const { budgets, isLoading, createBudget, updateBudget } = useDepartmentBudgets();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editBudget, setEditBudget] = useState<DepartmentBudget | null>(null);
  const [form, setForm] = useState({
    department: '', fiscal_year: new Date().getFullYear().toString(),
    total_budget: '', notes: '',
  });

  const filtered = budgets.filter(b =>
    b.department.toLowerCase().includes(search.toLowerCase())
  );

  const totals = useMemo(() => ({
    total: budgets.reduce((s, b) => s + Number(b.total_budget), 0),
    used: budgets.reduce((s, b) => s + Number(b.used_amount), 0),
    reserved: budgets.reduce((s, b) => s + Number(b.reserved_amount), 0),
    remaining: budgets.reduce((s, b) => s + Number(b.remaining_amount), 0),
  }), [budgets]);

  const handleSubmit = () => {
    if (!form.department || !form.total_budget) return;
    createBudget.mutate({
      department: form.department,
      fiscal_year: form.fiscal_year,
      total_budget: Number(form.total_budget),
      notes: form.notes || null,
    }, {
      onSuccess: () => {
        setShowAdd(false);
        setForm({ department: '', fiscal_year: new Date().getFullYear().toString(), total_budget: '', notes: '' });
      },
    });
  };

  const handleUpdate = () => {
    if (!editBudget) return;
    updateBudget.mutate({
      id: editBudget.id,
      total_budget: Number(form.total_budget),
      notes: form.notes || null,
    }, {
      onSuccess: () => {
        setEditBudget(null);
        setForm({ department: '', fiscal_year: new Date().getFullYear().toString(), total_budget: '', notes: '' });
      },
    });
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-primary" /><span className="text-xs text-muted-foreground">Total Budget</span></div>
          <p className="text-xl font-bold">₹{totals.total.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-green-500" /><span className="text-xs text-muted-foreground">Used</span></div>
          <p className="text-xl font-bold">₹{totals.used.toLocaleString()}</p>
          {totals.total > 0 && <Progress value={(totals.used / totals.total) * 100} className="mt-2 h-1.5" />}
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Wallet className="w-4 h-4 text-amber-500" /><span className="text-xs text-muted-foreground">Reserved</span></div>
          <p className="text-xl font-bold">₹{totals.reserved.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><AlertTriangle className={`w-4 h-4 ${totals.remaining < 0 ? 'text-destructive' : 'text-muted-foreground'}`} /><span className="text-xs text-muted-foreground">Remaining</span></div>
          <p className={cn("text-xl font-bold", totals.remaining < 0 && "text-destructive")}>₹{totals.remaining.toLocaleString()}</p>
        </CardContent></Card>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search departments..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Button size="sm" onClick={() => { setForm({ department: '', fiscal_year: new Date().getFullYear().toString(), total_budget: '', notes: '' }); setShowAdd(true); }}>
          <Plus className="w-4 h-4 mr-1" />Add Budget
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Department</TableHead>
                <TableHead>Fiscal Year</TableHead>
                <TableHead>Total Budget</TableHead>
                <TableHead>Used</TableHead>
                <TableHead>Reserved</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Utilization</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No budgets configured. Add your first department budget.</TableCell></TableRow>
              ) : filtered.map(b => {
                const utilization = b.total_budget > 0 ? ((Number(b.used_amount) + Number(b.reserved_amount)) / Number(b.total_budget)) * 100 : 0;
                const isOver = Number(b.remaining_amount) < 0;
                const isWarning = utilization > 80 && !isOver;
                return (
                  <TableRow key={b.id} className={isOver ? 'bg-destructive/5' : ''}>
                    <TableCell className="font-medium">{b.department}</TableCell>
                    <TableCell>{b.fiscal_year}</TableCell>
                    <TableCell className="tabular-nums">₹{Number(b.total_budget).toLocaleString()}</TableCell>
                    <TableCell className="tabular-nums">₹{Number(b.used_amount).toLocaleString()}</TableCell>
                    <TableCell className="tabular-nums">₹{Number(b.reserved_amount).toLocaleString()}</TableCell>
                    <TableCell className={cn("tabular-nums font-medium", isOver && "text-destructive")}>₹{Number(b.remaining_amount).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(utilization, 100)} className={cn("w-16 h-1.5", isOver && "[&>div]:bg-destructive")} />
                        <span className="text-xs tabular-nums">{Math.round(utilization)}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {isOver ? <Badge variant="destructive" className="text-[10px]">Exceeded</Badge> :
                       isWarning ? <Badge className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Warning</Badge> :
                       <Badge className="text-[10px] bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">Healthy</Badge>}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                        setEditBudget(b);
                        setForm({ department: b.department, fiscal_year: b.fiscal_year, total_budget: String(b.total_budget), notes: b.notes || '' });
                      }}><Edit2 className="w-3.5 h-3.5" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Department Budget</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2"><Label>Department *</Label><Input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="e.g. Engineering, Marketing" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2"><Label>Fiscal Year</Label><Input value={form.fiscal_year} onChange={e => setForm(p => ({ ...p, fiscal_year: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Total Budget (₹) *</Label><Input type="number" value={form.total_budget} onChange={e => setForm(p => ({ ...p, total_budget: e.target.value }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.department || !form.total_budget || createBudget.isPending}>
              {createBudget.isPending ? 'Saving...' : 'Create Budget'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editBudget} onOpenChange={v => { if (!v) setEditBudget(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Budget — {editBudget?.department}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2"><Label>Total Budget (₹)</Label><Input type="number" value={form.total_budget} onChange={e => setForm(p => ({ ...p, total_budget: e.target.value }))} /></div>
            <div className="grid gap-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditBudget(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateBudget.isPending}>
              {updateBudget.isPending ? 'Saving...' : 'Update Budget'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BudgetControlTab;
