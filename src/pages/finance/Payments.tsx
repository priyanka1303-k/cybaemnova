import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Wallet, Receipt, TrendingUp, Calendar } from 'lucide-react';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';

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

  const stats = useMemo(() => {
    const total = payments.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonth = payments.filter((p: any) => new Date(p.payment_date) >= monthStart).reduce((s: number, p: any) => s + Number(p.amount), 0);
    const thisWeek = payments.filter((p: any) => (today.getTime() - new Date(p.payment_date).getTime()) <= 7 * 86400000).reduce((s: number, p: any) => s + Number(p.amount), 0);
    return { total, thisMonth, thisWeek, count: payments.length };
  }, [payments]);

  const flat = payments.map((p: any) => ({
    ...p,
    invoice_number: p.invoice?.invoice_number,
    business_name: p.invoice?.business_name,
  }));

  const columns: SmartColumn<any>[] = [
    { key: 'date', header: 'Date', sortable: true, accessor: r => r.payment_date,
      cell: r => <span className="font-medium">{format(new Date(r.payment_date), 'dd MMM yyyy')}</span> },
    { key: 'invoice', header: 'Invoice', cell: r => <span className="font-mono text-[13px]">{r.invoice_number || '—'}</span> },
    { key: 'customer', header: 'Customer', cell: r => <span>{r.business_name || '—'}</span> },
    { key: 'method', header: 'Method',
      cell: r => <Badge variant="secondary" className="capitalize text-[11px]">{r.method?.replace('_', ' ')}</Badge> },
    { key: 'ref', header: 'Reference', cell: r => <span className="text-sm text-muted-foreground">{r.reference_number || '—'}</span> },
    { key: 'amount', header: 'Amount', align: 'right', sortable: true, accessor: r => Number(r.amount),
      cell: r => <span className="font-semibold tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(r.amount)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments Received"
        subtitle={`${payments.length} payment${payments.length !== 1 ? 's' : ''} · ${fmtINR(stats.total)} collected`}
        kpis={
          <>
            <KPIWidget label="Total Collected" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={Wallet} accent="collected" />
            <KPIWidget label="This Month" value={stats.thisMonth} format={v => fmtINR(v, { compact: true })} icon={Calendar} accent="revenue" />
            <KPIWidget label="Last 7 Days" value={stats.thisWeek} format={v => fmtINR(v, { compact: true })} icon={TrendingUp} accent="ai" />
            <KPIWidget label="Transactions" value={stats.count} format={v => v.toString()} icon={Receipt} accent="pending" />
          </>
        }
      />

      <SmartTable
        rows={flat}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['invoice_number', 'business_name', 'reference_number'] as any}
        onRowClick={(r: any) => navigate(`/finance/invoices/${r.invoice_id}`)}
        emptyTitle="No payments recorded yet"
        emptyHint="Payments appear here once recorded against invoices."
      />
    </div>
  );
}
