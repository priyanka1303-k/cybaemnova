import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus } from 'lucide-react';
import { useSalesOrders } from '@/hooks/useSalesOrders';
import { format } from 'date-fns';

const statusColor: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700',
  approved: 'bg-blue-100 text-blue-800',
  processing: 'bg-amber-100 text-amber-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
};

export default function SalesOrders() {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useSalesOrders();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">Sales Orders</h2>
          <p className="text-sm text-muted-foreground">{orders.length} order{orders.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => navigate('/finance/sales-orders/new')}>
          <Plus className="h-4 w-4 mr-2" /> New Sales Order
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SO Number</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            )}
            {!isLoading && orders.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No sales orders yet</TableCell></TableRow>
            )}
            {orders.map(o => (
              <TableRow key={o.id} className="cursor-pointer" onClick={() => navigate(`/finance/sales-orders/${o.id}`)}>
                <TableCell className="font-mono text-sm">{o.so_number}</TableCell>
                <TableCell>{o.business_name}</TableCell>
                <TableCell>{format(new Date(o.created_at), 'dd MMM yyyy')}</TableCell>
                <TableCell><Badge className={statusColor[o.status] || ''} variant="secondary">{o.status}</Badge></TableCell>
                <TableCell className="text-right font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
