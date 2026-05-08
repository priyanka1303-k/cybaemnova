import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';

export default function Payments() {
  const { tenantId } = useTenantFilter();
  const navigate = useNavigate();
  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['gst_invoice_payments', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('gst_invoice_payments')
        .select('*, invoice:invoice_id(invoice_number, business_name, total_amount)')
        .eq('tenant_id', tenantId)
        .order('payment_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const total = payments.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">Payments Received</h2>
          <p className="text-sm text-muted-foreground">{payments.length} payment{payments.length !== 1 ? 's' : ''} · ₹{total.toLocaleString('en-IN')}</p>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>}
            {!isLoading && payments.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No payments recorded yet</TableCell></TableRow>}
            {payments.map((p: any) => (
              <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/finance/invoices/${p.invoice_id}`)}>
                <TableCell>{format(new Date(p.payment_date), 'dd MMM yyyy')}</TableCell>
                <TableCell className="font-mono text-sm">{p.invoice?.invoice_number || '—'}</TableCell>
                <TableCell>{p.invoice?.business_name || '—'}</TableCell>
                <TableCell><Badge variant="secondary" className="capitalize">{p.method.replace('_', ' ')}</Badge></TableCell>
                <TableCell className="text-sm">{p.reference_number || '-'}</TableCell>
                <TableCell className="text-right font-semibold">₹{Number(p.amount).toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
