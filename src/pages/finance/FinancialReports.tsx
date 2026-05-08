import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Download, FileText, Receipt, TrendingUp, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfMonth, endOfMonth, subMonths, differenceInDays, parseISO } from 'date-fns';
import PageHeader from '@/components/finance/ui/PageHeader';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import { fmtINR } from '@/lib/finance/format';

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

  const gst = useMemo(() => {
    const taxable = invoices.reduce((s, i) => s + Number(i.taxable_amount || 0), 0);
    const cgst = invoices.reduce((s, i) => s + Number(i.cgst_amount || 0), 0);
    const sgst = invoices.reduce((s, i) => s + Number(i.sgst_amount || 0), 0);
    const igst = invoices.reduce((s, i) => s + Number(i.igst_amount || 0), 0);
    const total = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
    const collected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    return { taxable, cgst, sgst, igst, total, collected, count: invoices.length };
  }, [invoices, payments]);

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

  const taxBreakdown = useMemo(() => {
    const byRate: Record<string, { taxable: number; tax: number; total: number; count: number }> = {};
    invoices.forEach(i => {
      const key = i.is_inter_state ? 'IGST (Inter-state)' : 'CGST + SGST (Intra-state)';
      const t = byRate[key] || { taxable: 0, tax: 0, total: 0, count: 0 };
      t.taxable += Number(i.taxable_amount || 0);
      t.tax += Number(i.cgst_amount || 0) + Number(i.sgst_amount || 0) + Number(i.igst_amount || 0);
      t.total += Number(i.total_amount || 0);
      t.count += 1;
      byRate[key] = t;
    });
    return Object.entries(byRate).map(([name, v]) => ({ name, ...v }));
  }, [invoices]);

  const overdueRows = useMemo(() => invoices.filter(i => Number(i.amount_due) > 0).map(i => ({
    ...i,
    daysOverdue: i.due_date ? differenceInDays(new Date(), parseISO(i.due_date)) : 0,
  })), [invoices]);

  const taxCols: SmartColumn<any>[] = [
    { key: 'name', header: 'Tax Type', cell: r => <span className="font-medium">{r.name}</span> },
    { key: 'count', header: 'Invoices', cell: r => r.count },
    { key: 'taxable', header: 'Taxable', align: 'right', cell: r => <span className="tabular-nums">{fmtINR(r.taxable)}</span> },
    { key: 'tax', header: 'Tax', align: 'right', cell: r => <span className="tabular-nums">{fmtINR(r.tax)}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.total)}</span> },
  ];

  const overdueCols: SmartColumn<any>[] = [
    { key: 'invoice_number', header: 'Invoice', cell: r => <span className="font-mono text-sm">{r.invoice_number}</span> },
    { key: 'business_name', header: 'Customer', cell: r => r.business_name },
    { key: 'due_date', header: 'Due', cell: r => r.due_date ? format(parseISO(r.due_date), 'dd MMM yyyy') : '—' },
    { key: 'daysOverdue', header: 'Aging', cell: r => (
      <span className={r.daysOverdue > 0 ? 'text-destructive font-medium' : 'text-muted-foreground'}>
        {r.daysOverdue > 0 ? `${r.daysOverdue}d overdue` : 'Current'}
      </span>
    )},
    { key: 'amount_due', header: 'Due', align: 'right', cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.amount_due)}</span> },
  ];

  const paymentCols: SmartColumn<any>[] = [
    { key: 'payment_date', header: 'Date', cell: r => format(parseISO(r.payment_date), 'dd MMM yyyy') },
    { key: 'method', header: 'Method', cell: r => <span className="capitalize">{r.method?.replace('_', ' ')}</span> },
    { key: 'reference_number', header: 'Reference', cell: r => r.reference_number || '—' },
    { key: 'amount', header: 'Amount', align: 'right', cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.amount)}</span> },
  ];

  const invoiceCols: SmartColumn<any>[] = [
    { key: 'invoice_number', header: 'Invoice', cell: r => <span className="font-mono text-sm">{r.invoice_number}</span> },
    { key: 'invoice_date', header: 'Date', cell: r => format(parseISO(r.invoice_date), 'dd MMM yyyy') },
    { key: 'business_name', header: 'Customer', cell: r => r.business_name },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'total_amount', header: 'Total', align: 'right', cell: r => <span className="tabular-nums">{fmtINR(r.total_amount)}</span> },
    { key: 'amount_due', header: 'Due', align: 'right', cell: r => <span className="tabular-nums text-[hsl(var(--finance-overdue))]">{fmtINR(r.amount_due)}</span> },
  ];

  const dateBar = (
    <FinanceCard className="p-3 flex items-end gap-3">
      <div>
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">From</Label>
        <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-9 w-[160px]" />
      </div>
      <div>
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">To</Label>
        <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-9 w-[160px]" />
      </div>
    </FinanceCard>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial Reports"
        subtitle="GST output, receivables aging, collections and invoice register"
        actions={dateBar}
        kpis={
          <>
            <KPIWidget label="Invoices" value={gst.count} icon={FileText} accent="revenue" format={n => n.toString()} />
            <KPIWidget label="Taxable Value" value={gst.taxable} icon={TrendingUp} accent="revenue" format={fmtINR} />
            <KPIWidget label="Total Tax" value={gst.cgst + gst.sgst + gst.igst} icon={Receipt} accent="pending" format={fmtINR} />
            <KPIWidget label="Collected" value={gst.collected} icon={TrendingUp} accent="collected" format={fmtINR} subtitle={`of ${fmtINR(gst.total)} billed`} />
          </>
        }
      />

      <Tabs defaultValue="gst" className="space-y-4">
        <TabsList className="bg-muted/40 h-10">
          <TabsTrigger value="gst">GST Summary</TabsTrigger>
          <TabsTrigger value="aging">Receivables Aging</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="invoices">Invoice Register</TabsTrigger>
        </TabsList>

        <TabsContent value="gst" className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">CGST</p><p className="text-xl font-bold mt-1 tabular-nums">{fmtINR(gst.cgst)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">SGST</p><p className="text-xl font-bold mt-1 tabular-nums">{fmtINR(gst.sgst)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">IGST</p><p className="text-xl font-bold mt-1 tabular-nums">{fmtINR(gst.igst)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Total Tax</p><p className="text-xl font-bold mt-1 tabular-nums text-[hsl(var(--finance-revenue))]">{fmtINR(gst.cgst + gst.sgst + gst.igst)}</p></FinanceCard>
          </div>
          <SmartTable
            rows={taxBreakdown}
            columns={taxCols}
            loading={loading}
            rowKey={r => r.name}
            emptyTitle="No GST records"
            emptyHint="Issue invoices in this period to see tax breakdown."
            toolbarRight={
              <Button size="sm" variant="outline" onClick={() => downloadCsv('gst-summary.csv', invoices.map(i => ({
                invoice: i.invoice_number, date: i.invoice_date, customer: i.business_name, gstin: i.client_gstin || '',
                taxable: i.taxable_amount, cgst: i.cgst_amount, sgst: i.sgst_amount, igst: i.igst_amount, total: i.total_amount,
              })))}>
                <Download className="h-4 w-4 mr-1.5" /> Export
              </Button>
            }
          />
        </TabsContent>

        <TabsContent value="aging" className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Current</p><p className="text-lg font-bold mt-1 tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(aging.current)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">1–30 days</p><p className="text-lg font-bold mt-1 tabular-nums text-[hsl(var(--finance-pending))]">{fmtINR(aging.d30)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">31–60 days</p><p className="text-lg font-bold mt-1 tabular-nums text-[hsl(var(--finance-pending))]">{fmtINR(aging.d60)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">61–90 days</p><p className="text-lg font-bold mt-1 tabular-nums text-[hsl(var(--finance-overdue))]">{fmtINR(aging.d90)}</p></FinanceCard>
            <FinanceCard className="p-4"><p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">90+ days</p><p className="text-lg font-bold mt-1 tabular-nums text-destructive">{fmtINR(aging.over)}</p></FinanceCard>
          </div>
          <SmartTable
            rows={overdueRows}
            columns={overdueCols}
            loading={loading}
            rowKey={r => r.id}
            searchKeys={['business_name', 'invoice_number'] as any}
            emptyTitle="All clear"
            emptyHint="No outstanding receivables in this period."
          />
        </TabsContent>

        <TabsContent value="payments">
          <SmartTable
            rows={payments}
            columns={paymentCols}
            loading={loading}
            rowKey={r => r.id}
            searchKeys={['reference_number'] as any}
            emptyTitle="No payments"
            emptyHint="No payments collected in this period."
            toolbarRight={
              <Button size="sm" variant="outline" onClick={() => downloadCsv('payments.csv', payments)}>
                <Download className="h-4 w-4 mr-1.5" /> Export
              </Button>
            }
          />
        </TabsContent>

        <TabsContent value="invoices">
          <SmartTable
            rows={invoices}
            columns={invoiceCols}
            loading={loading}
            rowKey={r => r.id}
            searchKeys={['invoice_number', 'business_name'] as any}
            emptyTitle="No invoices"
            emptyHint="No invoices issued in this period."
            toolbarRight={
              <Button size="sm" variant="outline" onClick={() => downloadCsv('invoice-register.csv', invoices.map(i => ({
                invoice: i.invoice_number, date: i.invoice_date, customer: i.business_name, status: i.status,
                total: i.total_amount, paid: i.amount_paid, due: i.amount_due,
              })))}>
                <Download className="h-4 w-4 mr-1.5" /> Export
              </Button>
            }
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
