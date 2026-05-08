import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Printer, BookOpen, ArrowUpRight, ArrowDownRight, Scale } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import { fmtINR } from '@/lib/finance/format';
import { Badge } from '@/components/ui/badge';

type Row = { id: string; date: string; type: 'invoice' | 'payment'; ref: string; description: string; debit: number; credit: number; balance: number };

export default function CustomerLedger() {
  const [customers, setCustomers] = useState<{ name: string; invoiceCount: number; outstanding: number }[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [from, setFrom] = useState(format(startOfMonth(subMonths(new Date(), 5)), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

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
        id: `inv-${i.id}`, date: i.invoice_date, type: 'invoice', ref: i.invoice_number,
        description: `Invoice ${i.invoice_number}`,
        debit: Number(i.total_amount || 0), credit: 0, balance: 0,
      }));
      (pays || []).forEach((p: any) => {
        const inv = (invs || []).find((i: any) => i.id === p.invoice_id);
        events.push({
          id: `pay-${p.id}`, date: p.payment_date, type: 'payment',
          ref: p.reference_number || p.id.slice(0, 8),
          description: `Payment via ${p.method?.replace('_', ' ')} · Inv ${inv?.invoice_number || ''}`,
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

  const columns: SmartColumn<Row>[] = [
    { key: 'date', header: 'Date', cell: r => <span className="whitespace-nowrap font-medium">{format(parseISO(r.date), 'dd MMM yyyy')}</span> },
    { key: 'type', header: 'Type', cell: r => (
      <Badge variant="outline" className={`text-[11px] capitalize ${r.type === 'invoice' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-success/10 text-success border-success/20'}`}>
        {r.type === 'invoice' ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
        {r.type}
      </Badge>
    )},
    { key: 'ref', header: 'Reference', cell: r => <span className="font-mono text-xs">{r.ref}</span> },
    { key: 'desc', header: 'Description', cell: r => <span className="text-sm text-muted-foreground">{r.description}</span> },
    { key: 'debit', header: 'Debit', align: 'right', cell: r => r.debit ? <span className="tabular-nums">{fmtINR(r.debit)}</span> : <span className="text-muted-foreground/40">—</span> },
    { key: 'credit', header: 'Credit', align: 'right', cell: r => r.credit ? <span className="tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(r.credit)}</span> : <span className="text-muted-foreground/40">—</span> },
    { key: 'bal', header: 'Balance', align: 'right', cell: r => <span className={`font-semibold tabular-nums ${r.balance > 0 ? 'text-[hsl(var(--finance-overdue))]' : 'text-foreground'}`}>{fmtINR(r.balance)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Ledger"
        subtitle="Statement of account · debits, credits and running balance"
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" onClick={() => window.print()}><Printer className="h-4 w-4 mr-1.5" /> Print</Button>
            <Button variant="outline" size="sm" className="h-9" onClick={exportCsv}><Download className="h-4 w-4 mr-1.5" /> Export CSV</Button>
          </>
        }
      />

      <FinanceCard className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <Label>Customer</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
              <SelectContent>
                {customers.map(c => (
                  <SelectItem key={c.name} value={c.name}>
                    {c.name} {c.outstanding > 0 ? `· ${fmtINR(c.outstanding)} due` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div><Label>From</Label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        </div>
      </FinanceCard>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KPIWidget label="Total Invoiced" value={totals.debit} format={v => fmtINR(v, { compact: true })} icon={ArrowUpRight} accent="revenue" />
        <KPIWidget label="Total Paid" value={totals.credit} format={v => fmtINR(v, { compact: true })} icon={ArrowDownRight} accent="collected" />
        <KPIWidget label="Closing Balance" value={Math.abs(totals.balance)} format={v => fmtINR(v, { compact: true })} subtitle={totals.balance > 0 ? 'Customer owes' : totals.balance < 0 ? 'Credit balance' : 'Settled'} icon={Scale} accent={totals.balance > 0 ? 'overdue' : 'collected'} />
      </div>

      <SmartTable
        rows={rows}
        loading={loading}
        rowKey={r => r.id}
        columns={columns}
        searchKeys={['ref', 'description'] as any}
        emptyTitle="No transactions in this range"
        emptyHint="Adjust the date filters or pick another customer."
      />
    </div>
  );
}
