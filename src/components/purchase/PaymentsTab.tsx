import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Plus, Search, DollarSign, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { usePurchasePayments, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS } from '@/hooks/usePurchasePayments';
import { format, isPast } from 'date-fns';
import { cn } from '@/lib/utils';
import AddPaymentDialog from './AddPaymentDialog';

const PaymentsTab: React.FC = () => {
  const { payments, isLoading } = usePurchasePayments();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = payments.filter(p =>
    p.vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.invoice_number?.toLowerCase().includes(search.toLowerCase()) ||
    String(p.payment_number).includes(search)
  );

  const stats = useMemo(() => {
    const totalInvoiced = payments.reduce((s, p) => s + Number(p.invoice_amount || 0), 0);
    const totalPaid = payments.reduce((s, p) => s + Number(p.paid_amount || 0), 0);
    const totalBalance = payments.reduce((s, p) => s + Number(p.balance_amount || 0), 0);
    const overdue = payments.filter(p => p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled').length;
    return { totalInvoiced, totalPaid, totalBalance, overdue };
  }, [payments]);

  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><DollarSign className="w-4 h-4 text-primary" /><span className="text-xs text-muted-foreground">Total Invoiced</span></div>
          <p className="text-xl font-bold">₹{stats.totalInvoiced.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><CheckCircle className="w-4 h-4 text-green-500" /><span className="text-xs text-muted-foreground">Total Paid</span></div>
          <p className="text-xl font-bold">₹{stats.totalPaid.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Clock className="w-4 h-4 text-amber-500" /><span className="text-xs text-muted-foreground">Outstanding</span></div>
          <p className="text-xl font-bold">₹{stats.totalBalance.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><AlertTriangle className="w-4 h-4 text-destructive" /><span className="text-xs text-muted-foreground">Overdue</span></div>
          <p className="text-xl font-bold text-destructive">{stats.overdue}</p>
        </CardContent></Card>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search payments..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="w-4 h-4 mr-1" />Record Payment</Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment #</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>PO #</TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead>Invoice Amt</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">No payments found</TableCell></TableRow>
              ) : filtered.map(p => {
                const isOverdue = p.due_date && isPast(new Date(p.due_date)) && p.status !== 'paid' && p.status !== 'cancelled';
                return (
                  <TableRow key={p.id} className={isOverdue ? 'bg-destructive/5' : ''}>
                    <TableCell className="font-medium">PAY-{p.payment_number}</TableCell>
                    <TableCell>{p.vendor?.vendor_name || '—'}</TableCell>
                    <TableCell>{p.purchase_order ? `PO-${p.purchase_order.po_number}` : '—'}</TableCell>
                    <TableCell>{p.invoice_number || '—'}</TableCell>
                    <TableCell className="tabular-nums">₹{Number(p.invoice_amount).toLocaleString()}</TableCell>
                    <TableCell className="tabular-nums font-medium text-green-600 dark:text-green-400">₹{Number(p.paid_amount).toLocaleString()}</TableCell>
                    <TableCell className="tabular-nums">{Number(p.balance_amount) > 0 ? <span className="text-destructive">₹{Number(p.balance_amount).toLocaleString()}</span> : '₹0'}</TableCell>
                    <TableCell>{p.due_date ? <span className={isOverdue ? 'text-destructive font-medium' : ''}>{format(new Date(p.due_date), 'dd MMM yyyy')}</span> : '—'}</TableCell>
                    <TableCell className="capitalize text-xs">{(p.payment_method || '').replace('_', ' ')}</TableCell>
                    <TableCell><Badge className={cn('text-[10px]', PAYMENT_STATUS_COLORS[isOverdue ? 'overdue' : p.status])}>{isOverdue ? 'Overdue' : PAYMENT_STATUS_LABELS[p.status] || p.status}</Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddPaymentDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default PaymentsTab;
