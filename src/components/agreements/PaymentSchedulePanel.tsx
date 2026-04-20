import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, Pencil, Check, X, IndianRupee } from 'lucide-react';
import { useAgreementFinancials, type AgreementInstallment } from '@/hooks/useAgreementFinancials';
import { INSTALLMENT_STATUS_LABELS, sumRows, type InstallmentStatus } from '@/lib/agreements/paymentSchedule';
import { format, parseISO } from 'date-fns';

const STATUS_COLORS: Record<InstallmentStatus, string> = {
  pending: 'bg-muted text-muted-foreground',
  invoiced: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  paid: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  overdue: 'bg-destructive/10 text-destructive',
  waived: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  cancelled: 'bg-slate-500/10 text-slate-600',
};

interface Props { agreementId: string; }

export const PaymentSchedulePanel: React.FC<Props> = ({ agreementId }) => {
  const { schedule, payment, updateInstallment, deleteInstallment, addInstallment } = useAgreementFinancials(agreementId);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<AgreementInstallment>>({});
  const [adding, setAdding] = useState(false);
  const [newRow, setNewRow] = useState({ period_label: '', amount: '', due_date: '' });

  const total = sumRows(schedule);
  const paidTotal = schedule.filter(s => s.status === 'paid').reduce((a, s) => a + Number(s.paid_amount || s.amount), 0);
  const pendingTotal = total - paidTotal;

  const startEdit = (row: AgreementInstallment) => {
    setEditId(row.id);
    setDraft({ amount: row.amount, due_date: row.due_date, period_label: row.period_label, status: row.status });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await updateInstallment.mutateAsync({ id: editId, patch: draft });
    setEditId(null);
    setDraft({});
  };

  const handleAdd = async () => {
    if (!newRow.amount || !newRow.due_date) return;
    await addInstallment.mutateAsync({
      installment_no: (schedule[schedule.length - 1]?.installment_no || 0) + 1,
      period_label: newRow.period_label || null,
      amount: Number(newRow.amount),
      due_date: newRow.due_date,
      status: 'pending',
      notes: null,
    } as any);
    setAdding(false);
    setNewRow({ period_label: '', amount: '', due_date: '' });
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-sm font-semibold">Payment Schedule</h3>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="h-7 text-xs">
          <Plus className="h-3 w-3 mr-1" /> Add
        </Button>
      </div>

      {schedule.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-muted/50 p-2">
            <div className="text-[10px] uppercase text-muted-foreground">Total</div>
            <div className="text-xs font-semibold flex items-center justify-center"><IndianRupee className="h-3 w-3" />{total.toLocaleString('en-IN')}</div>
          </div>
          <div className="rounded bg-emerald-500/10 p-2">
            <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300">Paid</div>
            <div className="text-xs font-semibold flex items-center justify-center text-emerald-700 dark:text-emerald-300"><IndianRupee className="h-3 w-3" />{paidTotal.toLocaleString('en-IN')}</div>
          </div>
          <div className="rounded bg-amber-500/10 p-2">
            <div className="text-[10px] uppercase text-amber-700 dark:text-amber-300">Pending</div>
            <div className="text-xs font-semibold flex items-center justify-center text-amber-700 dark:text-amber-300"><IndianRupee className="h-3 w-3" />{pendingTotal.toLocaleString('en-IN')}</div>
          </div>
        </div>
      )}

      {schedule.length === 0 && !adding ? (
        <div className="text-center text-xs text-muted-foreground py-8 border border-dashed rounded">
          No installments yet.<br />Set payment terms above and click <b>Generate</b>.
        </div>
      ) : (
        <div className="overflow-x-auto -mx-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8">#</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((row) => {
                const isEdit = editId === row.id;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-[11px]">{row.installment_no}</TableCell>
                    <TableCell>
                      {isEdit ? (
                        <Input value={String(draft.period_label || '')} onChange={(e) => setDraft({ ...draft, period_label: e.target.value })} className="h-7 text-xs" />
                      ) : (
                        <span className="text-xs">{row.period_label || '—'}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {isEdit ? (
                        <Input type="number" value={String(draft.amount || '')} onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })} className="h-7 text-xs text-right w-24 ml-auto" />
                      ) : (
                        <span className="text-xs font-medium">₹{Number(row.amount).toLocaleString('en-IN')}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEdit ? (
                        <Input type="date" value={String(draft.due_date || '')} onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} className="h-7 text-xs" />
                      ) : (
                        <span className="text-xs">{row.due_date ? format(parseISO(row.due_date), 'dd MMM yy') : '—'}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEdit ? (
                        <Select value={String(draft.status || 'pending')} onValueChange={(v) => setDraft({ ...draft, status: v as InstallmentStatus })}>
                          <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {Object.entries(INSTALLMENT_STATUS_LABELS).map(([k, v]) => (
                              <SelectItem key={k} value={k}>{v}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge className={`${STATUS_COLORS[row.status]} border-0 text-[10px]`}>
                          {INSTALLMENT_STATUS_LABELS[row.status]}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-0.5 justify-end">
                        {isEdit ? (
                          <>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={saveEdit}><Check className="h-3 w-3 text-emerald-600" /></Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditId(null)}><X className="h-3 w-3" /></Button>
                          </>
                        ) : (
                          <>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => startEdit(row)}><Pencil className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => deleteInstallment.mutate(row.id)}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {adding && (
                <TableRow>
                  <TableCell className="text-[11px] font-mono">+</TableCell>
                  <TableCell><Input value={newRow.period_label} onChange={(e) => setNewRow({ ...newRow, period_label: e.target.value })} placeholder="Label" className="h-7 text-xs" /></TableCell>
                  <TableCell><Input type="number" value={newRow.amount} onChange={(e) => setNewRow({ ...newRow, amount: e.target.value })} className="h-7 text-xs text-right w-24 ml-auto" /></TableCell>
                  <TableCell><Input type="date" value={newRow.due_date} onChange={(e) => setNewRow({ ...newRow, due_date: e.target.value })} className="h-7 text-xs" /></TableCell>
                  <TableCell><Badge className="bg-muted text-[10px] border-0">Pending</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-0.5 justify-end">
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleAdd}><Check className="h-3 w-3 text-emerald-600" /></Button>
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setAdding(false)}><X className="h-3 w-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
};
