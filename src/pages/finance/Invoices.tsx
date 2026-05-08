import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus } from 'lucide-react';
import { useGstInvoices } from '@/hooks/useGstInvoices';
import { format } from 'date-fns';

const statusColor: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700',
  sent: 'bg-blue-100 text-blue-800',
  partial: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  overdue: 'bg-red-100 text-red-800',
  cancelled: 'bg-zinc-200 text-zinc-700',
};

export default function Invoices() {
  const navigate = useNavigate();
  const { data: invoices = [], isLoading } = useGstInvoices();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">GST Invoices</h2>
          <p className="text-sm text-muted-foreground">{invoices.length} invoice{invoices.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => navigate('/finance/invoices/new')}>
          <Plus className="h-4 w-4 mr-2" /> New Invoice
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Due Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            )}
            {!isLoading && invoices.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No invoices yet</TableCell></TableRow>
            )}
            {invoices.map(i => (
              <TableRow key={i.id} className="cursor-pointer" onClick={() => navigate(`/finance/invoices/${i.id}`)}>
                <TableCell className="font-mono text-sm">{i.invoice_number}</TableCell>
                <TableCell>{i.business_name}</TableCell>
                <TableCell>{format(new Date(i.invoice_date), 'dd MMM yyyy')}</TableCell>
                <TableCell>{i.due_date ? format(new Date(i.due_date), 'dd MMM') : '-'}</TableCell>
                <TableCell><Badge className={statusColor[i.status] || ''} variant="secondary">{i.status}</Badge></TableCell>
                <TableCell className="text-right font-semibold">₹{Number(i.total_amount).toLocaleString('en-IN')}</TableCell>
                <TableCell className="text-right text-amber-700">₹{Number(i.amount_due).toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
