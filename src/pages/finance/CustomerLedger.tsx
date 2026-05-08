import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Download, Printer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, subMonths, startOfMonth, endOfMonth } from 'date-fns';

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

type Row = { date: string; type: 'invoice' | 'payment'; ref: string; description: string; debit: number; credit: number; balance: number };

export default function CustomerLedger() {
  const [customers, setCustomers] = useState<{ name: string; invoiceCount: number; outstanding: number }[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [from, setFrom] = useState(format(startOfMonth(subMonths(new Date(), 5)), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  // Load customer list (distinct from invoices)
  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any).from('gst_invoices').select('business_name, amount_due').limit(2000);
      const map = new Map<string, { invoiceCount: number; outstanding: number }>();
      (data || []).forEach((i: any) => {
        const name = i.business_name;
        if (!name) return;
        const cur = map.get(name) || { invoiceCount: 0, outstanding: 0 };
        cur.invoiceCount += 1;
        cur.outstanding += Number(i.amount_due || 0);
        map.set(name, cur);
      });
      const list = Array.from(map.entries())
        .map(([name, v]) => ({ name, ...v }))
        .sort((a, b) => b.outstanding - a.outstanding);
      setCustomers(list);
      if (list.length && !selected) setSelected(list[0].name);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load ledger rows
  useEffect(() => {
    if (!selected) return;
    (async () => {
      setLoading(true);
      const { data: invs } = await (supabase as any).from('gst_invoices')
        .select('id, invoice_number, invoice_date, total_amount, amount_paid, amount_due, status')
        .eq('business_name', selected)
        .gte('invoice_date', from).lte('invoice_date', to)
        .order('invoice_date');

      const ids = (invs || []).map((i: any) => i.id);
      const { data: pays } = ids.length
        ? await (supabase as any).from('gst_invoice_payments')
            .select('id, invoice_id, payment_date, amount, method, reference_number')
            .in('invoice_id', ids)
            .order('payment_date')
        : { data: [] };

      const events: Row[] = [];
      (invs || []).forEach((i: any) => events.push({
        date: i.invoice_date, type: 'invoice', ref: i.invoice_number,
        description: `Invoice ${i.invoice_number}`,
        debit: Number(i.total_amount || 0), credit: 0, balance: 0,
      }));
      (pays || []).forEach((p: any) => {
        const inv = (invs || []).find((i: any) => i.id === p.invoice_id);
        events.push({
          date: p.payment_date, type: 'payment',
          ref: p.reference_number || p.id.slice(0, 8),
          description: `Payment received via ${p.method?.replace('_', ' ')} • Inv ${inv?.invoice_number || ''}`,
          debit: 0, credit: Number(p.amount || 0), balance: 0,
        });
      });
      events.sort((a, b) => a.date.localeCompare(b.date));
      let bal = 0;
      events.forEach(e => { bal += e.debit - e.credit; e.balance = bal; });
      setRows(events);
      setLoading(false);
    })();
  }, [selected, from, to]);

  const totals = useMemo(() => {
    const debit = rows.reduce((s, r) => s + r.debit, 0);
    const credit = rows.reduce((s, r) => s + r.credit, 0);
    return { debit, credit, balance: debit - credit };
  }, [rows]);

  const exportCsv = () => {
    const csv = ['Date,Type,Reference,Description,Debit,Credit,Balance', ...rows.map(r =>
      [r.date, r.type, r.ref, JSON.stringify(r.description), r.debit, r.credit, r.balance].join(',')
    )].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = `ledger-${selected}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Customer Ledger</h2>
          <p className="text-sm text-muted-foreground">Statement of account · debits, credits, running balance</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-4 w-4 mr-1" /> Export</Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <Label>Customer</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
              <SelectContent>
                {customers.map(c => (
                  <SelectItem key={c.name} value={c.name}>
                    {c.name} {c.outstanding > 0 ? `· ${inr(c.outstanding)} due` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div><Label>From</Label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Total Invoiced</p><p className="text-xl font-bold">{inr(totals.debit)}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Total Paid</p><p className="text-xl font-bold text-emerald-700">{inr(totals.credit)}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Closing Balance</p><p className={`text-xl font-bold ${totals.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{inr(totals.balance)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Statement of Account</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Loading...</TableCell></TableRow>}
              {!loading && !rows.length && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No transactions in range</TableCell></TableRow>}
              {rows.map((r, idx) => (
                <TableRow key={idx}>
                  <TableCell className="whitespace-nowrap">{format(parseISO(r.date), 'dd MMM yyyy')}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={r.type === 'invoice' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}>{r.type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{r.ref}</TableCell>
                  <TableCell className="text-sm">{r.description}</TableCell>
                  <TableCell className="text-right">{r.debit ? inr(r.debit) : '-'}</TableCell>
                  <TableCell className="text-right text-emerald-700">{r.credit ? inr(r.credit) : '-'}</TableCell>
                  <TableCell className={`text-right font-semibold ${r.balance > 0 ? 'text-amber-700' : ''}`}>{inr(r.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
