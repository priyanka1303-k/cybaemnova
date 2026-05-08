import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfMonth, endOfMonth, subMonths, differenceInDays, parseISO } from 'date-fns';

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const downloadCsv = (filename: string, rows: any[]) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

export default function FinancialReports() {
  const [from, setFrom] = useState(format(startOfMonth(subMonths(new Date(), 2)), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [inv, pay] = await Promise.all([
        (supabase as any).from('gst_invoices')
          .select('*')
          .gte('invoice_date', from).lte('invoice_date', to)
          .order('invoice_date', { ascending: false }),
        (supabase as any).from('gst_invoice_payments')
          .select('*')
          .gte('payment_date', from).lte('payment_date', to)
          .order('payment_date', { ascending: false }),
      ]);
      setInvoices(inv.data || []);
      setPayments(pay.data || []);
      setLoading(false);
    })();
  }, [from, to]);

  const gstSummary = useMemo(() => {
    const taxable = invoices.reduce((s, i) => s + Number(i.taxable_amount || 0), 0);
    const cgst = invoices.reduce((s, i) => s + Number(i.cgst_amount || 0), 0);
    const sgst = invoices.reduce((s, i) => s + Number(i.sgst_amount || 0), 0);
    const igst = invoices.reduce((s, i) => s + Number(i.igst_amount || 0), 0);
    const total = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
    return { taxable, cgst, sgst, igst, total, count: invoices.length };
  }, [invoices]);

  const aging = useMemo(() => {
    const buckets = { current: 0, d30: 0, d60: 0, d90: 0, over: 0 };
    invoices.forEach(i => {
      const due = Number(i.amount_due || 0);
      if (due <= 0 || !i.due_date) return;
      const days = differenceInDays(new Date(), parseISO(i.due_date));
      if (days <= 0) buckets.current += due;
      else if (days <= 30) buckets.d30 += due;
      else if (days <= 60) buckets.d60 += due;
      else if (days <= 90) buckets.d90 += due;
      else buckets.over += due;
    });
    return buckets;
  }, [invoices]);

  const hsnSummary = useMemo(() => {
    // Group invoices by status x rate (simplified — full HSN rollup would need items)
    const byRate: Record<string, { taxable: number; tax: number; total: number; count: number }> = {};
    invoices.forEach(i => {
      const key = i.is_inter_state ? 'IGST' : 'CGST+SGST';
      const t = byRate[key] || { taxable: 0, tax: 0, total: 0, count: 0 };
      t.taxable += Number(i.taxable_amount || 0);
      t.tax += Number(i.cgst_amount || 0) + Number(i.sgst_amount || 0) + Number(i.igst_amount || 0);
      t.total += Number(i.total_amount || 0);
      t.count += 1;
      byRate[key] = t;
    });
    return byRate;
  }, [invoices]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Financial Reports</h2>
          <p className="text-sm text-muted-foreground">GST summary, aging analysis, payments collected</p>
        </div>
        <div className="flex gap-3 items-end">
          <div><Label className="text-xs">From</Label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
          <div><Label className="text-xs">To</Label><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Invoices</p><p className="text-2xl font-bold">{gstSummary.count}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Taxable Value</p><p className="text-2xl font-bold">{inr(gstSummary.taxable)}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Total Tax</p><p className="text-2xl font-bold">{inr(gstSummary.cgst + gstSummary.sgst + gstSummary.igst)}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Grand Total</p><p className="text-2xl font-bold text-emerald-700">{inr(gstSummary.total)}</p></CardContent></Card>
      </div>

      <Tabs defaultValue="gst">
        <TabsList>
          <TabsTrigger value="gst">GST Summary</TabsTrigger>
          <TabsTrigger value="aging">Receivables Aging</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="invoices">Invoice Register</TabsTrigger>
        </TabsList>

        <TabsContent value="gst">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <CardTitle>GST Output Summary</CardTitle>
              <Button size="sm" variant="outline" onClick={() => downloadCsv('gst-summary.csv', invoices.map(i => ({
                invoice: i.invoice_number, date: i.invoice_date, customer: i.business_name, gstin: i.client_gstin || '',
                taxable: i.taxable_amount, cgst: i.cgst_amount, sgst: i.sgst_amount, igst: i.igst_amount, total: i.total_amount,
              })))}><Download className="h-4 w-4 mr-1" /> Export CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">CGST</p><p className="text-lg font-semibold">{inr(gstSummary.cgst)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">SGST</p><p className="text-lg font-semibold">{inr(gstSummary.sgst)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">IGST</p><p className="text-lg font-semibold">{inr(gstSummary.igst)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Total Tax</p><p className="text-lg font-semibold">{inr(gstSummary.cgst + gstSummary.sgst + gstSummary.igst)}</p></CardContent></Card>
              </div>
              <Table>
                <TableHeader><TableRow><TableHead>Tax Type</TableHead><TableHead>Invoices</TableHead><TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">Tax</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                <TableBody>
                  {Object.entries(hsnSummary).map(([k, v]) => (
                    <TableRow key={k}>
                      <TableCell className="font-medium">{k}</TableCell>
                      <TableCell>{v.count}</TableCell>
                      <TableCell className="text-right">{inr(v.taxable)}</TableCell>
                      <TableCell className="text-right">{inr(v.tax)}</TableCell>
                      <TableCell className="text-right font-semibold">{inr(v.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="aging">
          <Card>
            <CardHeader><CardTitle>Accounts Receivable Aging</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Current</p><p className="text-lg font-semibold text-emerald-700">{inr(aging.current)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">1–30 days</p><p className="text-lg font-semibold text-amber-700">{inr(aging.d30)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">31–60 days</p><p className="text-lg font-semibold text-orange-700">{inr(aging.d60)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">61–90 days</p><p className="text-lg font-semibold text-red-600">{inr(aging.d90)}</p></CardContent></Card>
                <Card><CardContent className="pt-3"><p className="text-xs text-muted-foreground">90+ days</p><p className="text-lg font-semibold text-red-800">{inr(aging.over)}</p></CardContent></Card>
              </div>
              <Table className="mt-4">
                <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Customer</TableHead><TableHead>Due Date</TableHead><TableHead>Days Overdue</TableHead><TableHead className="text-right">Due</TableHead></TableRow></TableHeader>
                <TableBody>
                  {invoices.filter(i => Number(i.amount_due) > 0).map(i => {
                    const days = i.due_date ? differenceInDays(new Date(), parseISO(i.due_date)) : 0;
                    return (
                      <TableRow key={i.id}>
                        <TableCell className="font-mono text-sm">{i.invoice_number}</TableCell>
                        <TableCell>{i.business_name}</TableCell>
                        <TableCell>{i.due_date ? format(parseISO(i.due_date), 'dd MMM yyyy') : '-'}</TableCell>
                        <TableCell className={days > 0 ? 'text-red-600' : ''}>{days > 0 ? `${days}d` : 'Current'}</TableCell>
                        <TableCell className="text-right font-semibold">{inr(i.amount_due)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <CardTitle>Payments Collected</CardTitle>
              <Button size="sm" variant="outline" onClick={() => downloadCsv('payments.csv', payments)}><Download className="h-4 w-4 mr-1" /> Export</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payments.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>{format(parseISO(p.payment_date), 'dd MMM yyyy')}</TableCell>
                      <TableCell className="capitalize">{p.method?.replace('_', ' ')}</TableCell>
                      <TableCell>{p.reference_number || '-'}</TableCell>
                      <TableCell className="text-right font-semibold">{inr(p.amount)}</TableCell>
                    </TableRow>
                  ))}
                  {!payments.length && !loading && <TableRow><TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No payments in range</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <CardTitle>Invoice Register</CardTitle>
              <Button size="sm" variant="outline" onClick={() => downloadCsv('invoice-register.csv', invoices.map(i => ({
                invoice: i.invoice_number, date: i.invoice_date, customer: i.business_name, status: i.status,
                total: i.total_amount, paid: i.amount_paid, due: i.amount_due,
              })))}><Download className="h-4 w-4 mr-1" /> Export</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Due</TableHead></TableRow></TableHeader>
                <TableBody>
                  {invoices.map(i => (
                    <TableRow key={i.id}>
                      <TableCell className="font-mono text-sm">{i.invoice_number}</TableCell>
                      <TableCell>{format(parseISO(i.invoice_date), 'dd MMM yyyy')}</TableCell>
                      <TableCell>{i.business_name}</TableCell>
                      <TableCell className="capitalize">{i.status}</TableCell>
                      <TableCell className="text-right">{inr(i.total_amount)}</TableCell>
                      <TableCell className="text-right text-amber-700">{inr(i.amount_due)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
