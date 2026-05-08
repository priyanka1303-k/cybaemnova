import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, FileText, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useFinanceQuotations } from '@/hooks/useFinanceQuotations';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import { fmtINR } from '@/lib/finance/format';

export default function Quotations() {
  const navigate = useNavigate();
  const { data: quotes = [], isLoading } = useFinanceQuotations();
  const [chip, setChip] = useState('all');

  const stats = useMemo(() => {
    const total = quotes.reduce((s: number, q: any) => s + Number(q.total_amount || 0), 0);
    const accepted = quotes.filter((q: any) => q.status === 'accepted').reduce((s: number, q: any) => s + Number(q.total_amount || 0), 0);
    const sent = quotes.filter((q: any) => q.status === 'sent').length;
    const winRate = quotes.length ? (quotes.filter((q: any) => q.status === 'accepted').length / quotes.length) * 100 : 0;
    return { total, accepted, sent, winRate };
  }, [quotes]);

  const counts = useMemo(() => ({
    all: quotes.length,
    draft: quotes.filter((q: any) => q.status === 'draft').length,
    sent: quotes.filter((q: any) => q.status === 'sent').length,
    accepted: quotes.filter((q: any) => q.status === 'accepted').length,
    rejected: quotes.filter((q: any) => q.status === 'rejected').length,
    expired: quotes.filter((q: any) => q.status === 'expired').length,
  }), [quotes]);

  const filtered = chip === 'all' ? quotes : quotes.filter((q: any) => q.status === chip);

  const columns: SmartColumn<any>[] = [
    {
      key: 'number', header: 'Quote', sortable: true, accessor: (r: any) => r.quotation_number || r.formatted_number,
      cell: r => (
        <div className="font-mono text-[13px] font-semibold">{r.formatted_number || `Q-${r.quotation_number}`}</div>
      ),
    },
    {
      key: 'client', header: 'Client', sortable: true, accessor: r => r.business_name,
      cell: r => (
        <div>
          <div className="font-medium text-foreground">{r.business_name}</div>
          {r.contact_person && <div className="text-xs text-muted-foreground">{r.contact_person}</div>}
        </div>
      ),
    },
    { key: 'date', header: 'Created', sortable: true, accessor: r => r.created_at,
      cell: r => <span className="text-muted-foreground">{format(new Date(r.created_at), 'dd MMM yyyy')}</span> },
    { key: 'valid', header: 'Valid Till',
      cell: r => r.valid_till ? <span className="text-muted-foreground">{format(new Date(r.valid_till), 'dd MMM yyyy')}</span> : '—' },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'total', header: 'Amount', align: 'right', sortable: true, accessor: r => Number(r.total_amount),
      cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.total_amount)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quotations"
        subtitle={`${quotes.length} quotation${quotes.length !== 1 ? 's' : ''} · ${fmtINR(stats.total)} pipeline`}
        actions={
          <Button onClick={() => navigate('/finance/quotations/new')} className="h-9 shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> New Quotation
          </Button>
        }
        kpis={
          <>
            <KPIWidget label="Pipeline Value" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={FileText} accent="revenue" />
            <KPIWidget label="Won" value={stats.accepted} format={v => fmtINR(v, { compact: true })} icon={CheckCircle2} accent="collected" />
            <KPIWidget label="Awaiting Reply" value={stats.sent} format={v => v.toString()} icon={Clock} accent="pending" />
            <KPIWidget label="Win Rate" value={stats.winRate} format={v => `${v.toFixed(1)}%`} icon={XCircle} accent="ai" />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['quotation_number', 'business_name', 'contact_person'] as any}
        onRowClick={(r: any) => navigate(`/finance/quotations/${r.id}`)}
        emptyTitle="No quotations yet"
        emptyHint="Send your first quotation to track sales pipeline."
        activeChip={chip}
        onChipChange={setChip}
        filterChips={[
          { label: 'All', value: 'all', count: counts.all },
          { label: 'Draft', value: 'draft', count: counts.draft },
          { label: 'Sent', value: 'sent', count: counts.sent },
          { label: 'Accepted', value: 'accepted', count: counts.accepted },
          { label: 'Rejected', value: 'rejected', count: counts.rejected },
          { label: 'Expired', value: 'expired', count: counts.expired },
        ]}
      />
    </div>
  );
}
