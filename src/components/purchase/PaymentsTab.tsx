import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, DollarSign, Clock, CheckCircle, AlertTriangle, MoreHorizontal, Eye, Pencil, Trash2, Filter, RefreshCw } from 'lucide-react';
import { usePurchasePayments, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS, PAYMENT_STATUSES, PurchasePayment } from '@/hooks/usePurchasePayments';
import { format, isPast } from 'date-fns';
import { cn } from '@/lib/utils';
import AddPaymentDialog from './AddPaymentDialog';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const PaymentsTab: React.FC = () => {
  const { payments, isLoading, updatePayment, deletePayment, bulkDeletePayments } = usePurchasePayments();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteItem, setDeleteItem] = useState<PurchasePayment | null>(null);
  const [viewItem, setViewItem] = useState<PurchasePayment | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusChange, setStatusChange] = useState<{ payment: PurchasePayment; newStatus: string } | null>(null);

  const filtered = payments.filter(p => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    return p.vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) ||
      p.invoice_number?.toLowerCase().includes(search.toLowerCase()) ||
      String(p.payment_number).includes(search);
  });

  const stats = useMemo(() => {
    const totalInvoiced = payments.reduce((s, p) => s + Number(p.invoice_amount || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + Number(p.paid_amount || 0), 0);
    const totalBalance = payments.reduce((s, p) => s + Number(p.balance_amount || 0), 0);
    const overdue = payments.filter(p => p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled').length;
    return { totalInvoiced, totalPaid, totalBalance, overdue };
  }, [payments]);

  const canDelete = (p: PurchasePayment) => ['pending', 'cancelled'].includes(p.status);

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(p => p.id));

  const handleDelete = async () => {
    if (!deleteItem) return;
    await deletePayment.mutateAsync(deleteItem.id);
    setDeleteItem(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeletePayments.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const handleStatusChange = async () => {
    if (!statusChange) return;
    await updatePayment.mutateAsync({ id: statusChange.payment.id, status: statusChange.newStatus });
    setStatusChange(null);
  };

  return (
    <div className="space-y-5 mt-2">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Payments</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Track invoices and payment records</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="shadow-sm"><Plus className="w-4 h-4 mr-2" />Record Payment</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-primary/10"><DollarSign className="w-4 h-4 text-primary" /></div></div>
          <p className="text-xl font-bold">₹{stats.totalInvoiced.toLocaleString()}</p><p className="text-[11px] text-muted-foreground font-medium">Total Invoiced</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20"><CheckCircle className="w-4 h-4 text-green-600" /></div></div>
          <p className="text-xl font-bold text-green-600">₹{stats.totalPaid.toLocaleString()}</p><p className="text-[11px] text-muted-foreground font-medium">Total Paid</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/20"><Clock className="w-4 h-4 text-amber-600" /></div></div>
          <p className="text-xl font-bold">₹{stats.totalBalance.toLocaleString()}</p><p className="text-[11px] text-muted-foreground font-medium">Outstanding</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-destructive/10"><AlertTriangle className="w-4 h-4 text-destructive" /></div></div>
          <p className="text-xl font-bold text-destructive">{stats.overdue}</p><p className="text-[11px] text-muted-foreground font-medium">Overdue</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search payments..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 bg-muted/30 border-0" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-9 bg-muted/30 border-0"><Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {payments.length} payments</p>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-[40px]"><Checkbox checked={filtered.length > 0 && selectedIds.length === filtered.length} onCheckedChange={toggleAll} /></TableHead>
                <TableHead className="font-semibold text-xs">Payment #</TableHead>
                <TableHead className="font-semibold text-xs">Vendor</TableHead>
                <TableHead className="font-semibold text-xs">PO #</TableHead>
                <TableHead className="font-semibold text-xs">Invoice #</TableHead>
                <TableHead className="text-right font-semibold text-xs">Invoice Amt</TableHead>
                <TableHead className="text-right font-semibold text-xs">Paid</TableHead>
                <TableHead className="text-right font-semibold text-xs">Balance</TableHead>
                <TableHead className="font-semibold text-xs">Due Date</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={11} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 rounded-full bg-muted"><DollarSign className="w-6 h-6 text-muted-foreground" /></div>
                    <p className="text-sm font-medium">No payments found</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.map(p => {
                const isOverdue = p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled';
                return (
                  <TableRow key={p.id} className={cn('cursor-pointer hover:bg-primary/[0.02] transition-colors group', isOverdue && 'bg-destructive/5')} onClick={() => setViewItem(p)}>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Checkbox checked={selectedIds.includes(p.id)} onCheckedChange={() => toggleSelect(p.id)} />
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-primary">PAY-{p.payment_number}</TableCell>
                    <TableCell className="font-medium text-sm">{p.vendor?.vendor_name || '—'}</TableCell>
                    <TableCell className="text-xs">{p.purchase_order ? `PO-${p.purchase_order.po_number}` : '—'}</TableCell>
                    <TableCell className="text-xs">{p.invoice_number || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{Number(p.invoice_amount).toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium text-green-600 dark:text-green-400">₹{Number(p.paid_amount).toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{Number(p.balance_amount) > 0 ? <span className="text-destructive">₹{Number(p.balance_amount).toLocaleString()}</span> : '₹0'}</TableCell>
                    <TableCell className="text-xs">{p.due_date ? <span className={isOverdue ? 'text-destructive font-medium' : ''}>{format(new Date(p.due_date), 'dd MMM yyyy')}</span> : '—'}</TableCell>
                    <TableCell><Badge className={cn('text-[10px]', PAYMENT_STATUS_COLORS[isOverdue ? 'overdue' : p.status])}>{isOverdue ? 'Overdue' : PAYMENT_STATUS_LABELS[p.status] || p.status}</Badge></TableCell>
                    <TableCell onClick={e => e.stopPropagation()} className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => setViewItem(p)}><Eye className="h-3.5 w-3.5 mr-2" />View Details</DropdownMenuItem>
                          {p.status === 'pending' && (
                            <DropdownMenuItem onClick={() => setStatusChange({ payment: p, newStatus: 'paid' })}>
                              <CheckCircle className="h-3.5 w-3.5 mr-2" />Mark as Paid
                            </DropdownMenuItem>
                          )}
                          {p.status === 'pending' && (
                            <DropdownMenuItem onClick={() => setStatusChange({ payment: p, newStatus: 'partial' })}>
                              <RefreshCw className="h-3.5 w-3.5 mr-2" />Partial Payment
                            </DropdownMenuItem>
                          )}
                          {canDelete(p) && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setDeleteItem(p)} className="text-destructive focus:text-destructive">
                                <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <BulkDeleteBar selectedCount={selectedIds.length} entityLabel="Payments" onDelete={handleBulkDelete} onClear={() => setSelectedIds([])} isDeleting={bulkDeletePayments.isPending} />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteItem} onOpenChange={open => { if (!open) setDeleteItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">PAY-{deleteItem?.payment_number}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Change Confirmation */}
      <AlertDialog open={!!statusChange} onOpenChange={open => { if (!open) setStatusChange(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Payment Status</AlertDialogTitle>
            <AlertDialogDescription>
              Update <span className="font-semibold">PAY-{statusChange?.payment?.payment_number}</span> to <span className="font-semibold">{statusChange ? PAYMENT_STATUS_LABELS[statusChange.newStatus] : ''}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStatusChange}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Dialog */}
      <Dialog open={!!viewItem} onOpenChange={open => { if (!open) setViewItem(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>PAY-{viewItem?.payment_number} Details</DialogTitle></DialogHeader>
          {viewItem && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-muted-foreground">Vendor:</span> <span className="font-medium">{viewItem.vendor?.vendor_name}</span></div>
                <div><span className="text-muted-foreground">PO:</span> <span className="font-medium">{viewItem.purchase_order ? `PO-${viewItem.purchase_order.po_number}` : '—'}</span></div>
                <div><span className="text-muted-foreground">Invoice #:</span> <span className="font-medium">{viewItem.invoice_number || '—'}</span></div>
                <div><span className="text-muted-foreground">Invoice Date:</span> <span className="font-medium">{viewItem.invoice_date ? format(new Date(viewItem.invoice_date), 'dd MMM yyyy') : '—'}</span></div>
                <div><span className="text-muted-foreground">Invoice Amount:</span> <span className="font-medium">₹{Number(viewItem.invoice_amount).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Paid Amount:</span> <span className="font-medium text-green-600">₹{Number(viewItem.paid_amount).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Balance:</span> <span className="font-medium text-destructive">₹{Number(viewItem.balance_amount).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Method:</span> <span className="font-medium capitalize">{(viewItem.payment_method || '').replace('_', ' ')}</span></div>
                <div><span className="text-muted-foreground">Due Date:</span> <span className="font-medium">{viewItem.due_date ? format(new Date(viewItem.due_date), 'dd MMM yyyy') : '—'}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge className={cn('text-[10px] ml-1', PAYMENT_STATUS_COLORS[viewItem.status])}>{PAYMENT_STATUS_LABELS[viewItem.status]}</Badge></div>
              </div>
              {viewItem.payment_reference && <div><span className="text-muted-foreground">Reference:</span> <span className="font-medium">{viewItem.payment_reference}</span></div>}
              {viewItem.notes && <div><span className="text-muted-foreground">Notes:</span><p className="mt-1">{viewItem.notes}</p></div>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setViewItem(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AddPaymentDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default PaymentsTab;
