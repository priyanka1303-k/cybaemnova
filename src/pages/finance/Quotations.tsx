import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus } from 'lucide-react';
import { useFinanceQuotations } from '@/hooks/useFinanceQuotations';
import { format } from 'date-fns';

const statusColor: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700',
  sent: 'bg-blue-100 text-blue-800',
  accepted: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-amber-100 text-amber-800',
};

export default function Quotations() {
  const navigate = useNavigate();
  const { data: quotes = [], isLoading } = useFinanceQuotations();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">Quotations</h2>
          <p className="text-sm text-muted-foreground">{quotes.length} quotation{quotes.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => navigate('/finance/quotations/new')}>
          <Plus className="h-4 w-4 mr-2" /> New Quotation
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quote #</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Valid Till</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            )}
            {!isLoading && quotes.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No quotations yet</TableCell></TableRow>
            )}
            {quotes.map((q: any) => (
              <TableRow key={q.id} className="cursor-pointer" onClick={() => navigate(`/finance/quotations/${q.id}`)}>
                <TableCell className="font-mono text-sm">{q.formatted_number || `Q-${q.quotation_number}`}</TableCell>
                <TableCell>
                  <div className="font-medium">{q.business_name}</div>
                  {q.contact_person && <div className="text-xs text-muted-foreground">{q.contact_person}</div>}
                </TableCell>
                <TableCell>{format(new Date(q.created_at), 'dd MMM yyyy')}</TableCell>
                <TableCell>{q.valid_till ? format(new Date(q.valid_till), 'dd MMM yyyy') : '—'}</TableCell>
                <TableCell><Badge className={statusColor[q.status] || ''} variant="secondary">{q.status}</Badge></TableCell>
                <TableCell className="text-right font-semibold">₹{Number(q.total_amount || 0).toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
