import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Receipt, Download, CheckCircle2, AlertTriangle, Clock, FileText } from 'lucide-react';

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  status: string;
  invoice_date: string;
  due_date: string;
  paid_at: string | null;
  payment_provider: string | null;
  payment_id: string | null;
  invoice_pdf_url: string | null;
  line_items: any;
}

const PaymentHistorySection: React.FC = () => {
  const { tenant } = useTenant();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('tenant_invoices')
        .select('*')
        .eq('tenant_id', tenant.id)
        .order('invoice_date', { ascending: false })
        .limit(50);
      setInvoices((data || []) as unknown as Invoice[]);
      setLoading(false);
    };
    fetch();
  }, [tenant]);

  const statusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />;
      case 'overdue': return <AlertTriangle className="h-3.5 w-3.5 text-destructive" />;
      case 'pending': return <Clock className="h-3.5 w-3.5 text-amber-500" />;
      default: return <FileText className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  const statusVariant = (status: string): 'default' | 'destructive' | 'outline' | 'secondary' => {
    if (status === 'paid') return 'default';
    if (status === 'overdue') return 'destructive';
    if (status === 'pending') return 'outline';
    return 'secondary';
  };

  // Calculate totals
  const totalPaid = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
  const totalPending = invoices.filter(i => i.status === 'pending').reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Total Paid</p>
            <p className="text-xl font-bold text-emerald-600">₹{totalPaid.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Pending</p>
            <p className="text-xl font-bold text-amber-600">₹{totalPending.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground mb-1">Invoices</p>
            <p className="text-xl font-bold">{invoices.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Invoice Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-5 w-5" /> Invoices & Payments
          </CardTitle>
          <CardDescription>Complete billing history and downloadable invoices</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No invoices yet</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Gateway</TableHead>
                  <TableHead className="text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium text-sm">{inv.invoice_number}</TableCell>
                    <TableCell className="text-sm">{format(new Date(inv.invoice_date), 'MMM dd, yyyy')}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{format(new Date(inv.due_date), 'MMM dd')}</TableCell>
                    <TableCell className="text-right font-medium">
                      {inv.currency === 'INR' ? '₹' : inv.currency}{inv.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={statusVariant(inv.status)} className="gap-1 text-xs">
                        {statusIcon(inv.status)}
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {inv.payment_provider ? (
                        <Badge variant="outline" className="text-xs capitalize">{inv.payment_provider}</Badge>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      {inv.invoice_pdf_url && (
                        <Button variant="ghost" size="sm" asChild>
                          <a href={inv.invoice_pdf_url} target="_blank" rel="noopener noreferrer">
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentHistorySection;
