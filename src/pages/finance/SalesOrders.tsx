import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, ShoppingCart, CheckCircle2, Clock, RotateCw } from 'lucide-react';
import { useSalesOrders } from '@/hooks/useSalesOrders';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';

export default function SalesOrders() {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useSalesOrders();
  const [chip, setChip] = useState('all');

  const stats = useMemo(() => {
    const total = orders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const completed = orders.filter(o => o.status === 'completed').reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const processing = orders.filter(o => o.status === 'processing').length;
    return { total, completed, processing, count: orders.length };
  }, [orders]);

  const counts = useMemo(() => ({
    all: orders.length,
    draft: orders.filter(o => o.status === 'draft').length,
    approved: orders.filter(o => o.status === 'approved').length,
    processing: orders.filter(o => o.status === 'processing').length,
    completed: orders.filter(o => o.status === 'completed').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  }), [orders]);

  const filtered = chip === 'all' ? orders : orders.filter(o => o.status === chip);

  const columns: SmartColumn<any>[] = [
    { key: 'so', header: 'SO Number', sortable: true, accessor: r => r.so_number,
      cell: r => <span className="font-mono text-[13px] font-semibold">{r.so_number}</span> },
    { key: 'customer', header: 'Customer', sortable: true, accessor: r => r.business_name,
      cell: r => <span className="font-medium">{r.business_name}</span> },
    { key: 'date', header: 'Date', sortable: true, accessor: r => r.created_at,
      cell: r => <span className="text-muted-foreground">{format(new Date(r.created_at), 'dd MMM yyyy')}</span> },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'total', header: 'Amount', align: 'right', sortable: true, accessor: r => Number(r.total_amount),
      cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.total_amount)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Orders"
        subtitle={`${orders.length} order${orders.length !== 1 ? 's' : ''} · ${fmtINR(stats.total)} value`}
        actions={
          <Button onClick={() => navigate('/finance/sales-orders/new')} className="h-9 shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> New Sales Order
          </Button>
        }
        kpis={
          <>
            <KPIWidget label="Order Value" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={ShoppingCart} accent="revenue" />
            <KPIWidget label="Completed" value={stats.completed} format={v => fmtINR(v, { compact: true })} icon={CheckCircle2} accent="collected" />
            <KPIWidget label="In Process" value={stats.processing} format={v => v.toString()} icon={RotateCw} accent="pending" />
            <KPIWidget label="Total Orders" value={stats.count} format={v => v.toString()} icon={Clock} accent="ai" />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['so_number', 'business_name'] as any}
        onRowClick={(r: any) => navigate(`/finance/sales-orders/${r.id}`)}
        emptyTitle="No sales orders yet"
        emptyHint="Convert quotations or create sales orders directly."
        activeChip={chip}
        onChipChange={setChip}
        filterChips={[
          { label: 'All', value: 'all', count: counts.all },
          { label: 'Draft', value: 'draft', count: counts.draft },
          { label: 'Approved', value: 'approved', count: counts.approved },
          { label: 'Processing', value: 'processing', count: counts.processing },
          { label: 'Completed', value: 'completed', count: counts.completed },
          { label: 'Cancelled', value: 'cancelled', count: counts.cancelled },
        ]}
      />
    </div>
  );
}
