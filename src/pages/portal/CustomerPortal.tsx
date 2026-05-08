import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, FileText, Wallet, Receipt } from 'lucide-react';

export default function CustomerPortal() {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('customer-portal-fetch', { body: { token } });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        setData(data);
      } catch (e: any) {
        setError(e.message || 'Failed to load portal');
      } finally { setLoading(false); }
    })();
  }, [token]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (error) return <div className="min-h-screen flex items-center justify-center"><Card className="max-w-md"><CardContent className="pt-6 text-center text-destructive">{error}</CardContent></Card></div>;

  const { customer, invoices = [], payments = [], totals = {} } = data || {};

  return (
    <div className="min-h-screen bg-muted/30 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {customer?.name || customer?.email}</h1>
          <p className="text-muted-foreground">Your account overview</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground flex items-center gap-2"><Receipt className="h-4 w-4" />Total Billed</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">₹ {(totals.billed || 0).toFixed(2)}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground flex items-center gap-2"><Wallet className="h-4 w-4" />Total Paid</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">₹ {(totals.paid || 0).toFixed(2)}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4" />Outstanding</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-orange-600">₹ {(totals.outstanding || 0).toFixed(2)}</div></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Invoices</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Date</TableHead><TableHead>Due</TableHead><TableHead>Amount</TableHead><TableHead>Paid</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {invoices.map((i: any) => (
                  <TableRow key={i.id}>
                    <TableCell className="font-mono text-xs">{i.invoice_number}</TableCell>
                    <TableCell>{i.invoice_date}</TableCell>
                    <TableCell>{i.due_date || '—'}</TableCell>
                    <TableCell>{i.currency} {Number(i.total_amount).toFixed(2)}</TableCell>
                    <TableCell>{i.currency} {Number(i.amount_paid).toFixed(2)}</TableCell>
                    <TableCell><Badge variant={i.status === 'paid' ? 'default' : 'secondary'}>{i.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {invoices.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No invoices</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payment History</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead>Amount</TableHead></TableRow></TableHeader>
              <TableBody>
                {payments.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.payment_date}</TableCell>
                    <TableCell>{p.payment_method}</TableCell>
                    <TableCell className="font-mono text-xs">{p.reference_number || '—'}</TableCell>
                    <TableCell>₹ {Number(p.amount).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                {payments.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No payments</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">Secured portal · Powered by your CRM</p>
      </div>
    </div>
  );
}
