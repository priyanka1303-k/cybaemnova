import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, FileText, Send, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react';
import { useGstInvoices } from '@/hooks/useGstInvoices';
import { format } from 'date-fns';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import StatusChip from '@/components/finance/ui/StatusChip';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import PageHeader from '@/components/finance/ui/PageHeader';
import BulkActionBar from '@/components/finance/ui/BulkActionBar';
import { useSoftDelete } from '@/hooks/useFinanceSoftDelete';
import { fmtINR } from '@/lib/finance/format';

export default function Invoices() {
  const navigate = useNavigate();
  const { data: invoices = [], isLoading } = useGstInvoices();
  const [chip, setChip] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const softDelete = useSoftDelete('gst_invoices');

  const stats = useMemo(() => {
    const total = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
    const collected = invoices.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
    const overdueRows = invoices.filter(i => i.status === 'overdue' || (i.due_date && new Date(i.due_date) < new Date() && Number(i.amount_due) > 0));
    const overdue = overdueRows.reduce((s, i) => s + Number(i.amount_due || 0), 0);
    const draft = invoices.filter(i => i.status === 'draft').length;
    return { total, collected, overdue, overdueCount: overdueRows.length, draft };
  }, [invoices]);

  const counts = useMemo(() => ({
    all: invoices.length,
    draft: invoices.filter(i => i.status === 'draft').length,
    sent: invoices.filter(i => i.status === 'sent').length,
    partial: invoices.filter(i => i.status === 'partial').length,
    paid: invoices.filter(i => i.status === 'paid').length,
    overdue: invoices.filter(i => i.status === 'overdue').length,
  }), [invoices]);

  const filtered = chip === 'all' ? invoices : invoices.filter(i => i.status === chip);

  const columns: SmartColumn<any>[] = [
    {
      key: 'number', header: 'Invoice', sortable: true, accessor: r => r.invoice_number,
      cell: r => (
        <div>
          <div className="font-mono text-[13px] font-semibold text-foreground">{r.invoice_number}</div>
          <div className="text-[11px] text-muted-foreground capitalize">{r.invoice_type?.replace('_', ' ')}</div>
        </div>
      ),
    },
    {
      key: 'customer', header: 'Customer', sortable: true, accessor: r => r.business_name,
      cell: r => (
        <div>
          <div className="font-medium text-foreground">{r.business_name}</div>
          {r.contact_person && <div className="text-xs text-muted-foreground">{r.contact_person}</div>}
        </div>
      ),
    },
    { key: 'date', header: 'Date', sortable: true, accessor: r => r.invoice_date,
      cell: r => <span className="text-muted-foreground">{format(new Date(r.invoice_date), 'dd MMM yyyy')}</span> },
    { key: 'due', header: 'Due',
      cell: r => r.due_date ? <span className="text-muted-foreground">{format(new Date(r.due_date), 'dd MMM yyyy')}</span> : '—' },
    { key: 'status', header: 'Status', cell: r => <StatusChip status={r.status} /> },
    { key: 'total', header: 'Total', align: 'right', sortable: true, accessor: r => Number(r.total_amount),
      cell: r => <span className="font-semibold tabular-nums">{fmtINR(r.total_amount)}</span> },
    { key: 'due_amt', header: 'Balance', align: 'right', sortable: true, accessor: r => Number(r.amount_due),
      cell: r => Number(r.amount_due) > 0
        ? <span className="font-semibold tabular-nums text-[hsl(var(--finance-overdue))]">{fmtINR(r.amount_due)}</span>
        : <span className="text-muted-foreground tabular-nums">—</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} invoice${invoices.length !== 1 ? 's' : ''} · ${fmtINR(stats.total)} billed`}
        actions={
          <Button onClick={() => navigate('/finance/invoices/new')} className="h-9 shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> New Invoice
          </Button>
        }
        kpis={
          <>
            <KPIWidget label="Total Billed" value={stats.total} format={v => fmtINR(v, { compact: true })} icon={FileText} accent="revenue" />
            <KPIWidget label="Collected" value={stats.collected} format={v => fmtINR(v, { compact: true })} icon={CheckCircle2} accent="collected" />
            <KPIWidget label="Overdue" value={stats.overdue} format={v => fmtINR(v, { compact: true })} subtitle={`${stats.overdueCount} invoices`} icon={AlertTriangle} accent="overdue" />
            <KPIWidget label="Drafts" value={stats.draft} format={v => v.toString()} icon={Send} accent="pending" />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        searchKeys={['invoice_number', 'business_name', 'contact_person'] as any}
        onRowClick={(r: any) => navigate(`/finance/invoices/${r.id}`)}
        emptyTitle="No invoices yet"
        emptyHint="Create your first GST invoice to start billing customers."
        activeChip={chip}
        onChipChange={setChip}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        toolbarRight={
          <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={() => navigate('/finance/trash')}>
            <Trash2 className="h-3.5 w-3.5" /> Trash
          </Button>
        }
        filterChips={[
          { label: 'All', value: 'all', count: counts.all },
          { label: 'Draft', value: 'draft', count: counts.draft },
          { label: 'Sent', value: 'sent', count: counts.sent },
          { label: 'Partial', value: 'partial', count: counts.partial },
          { label: 'Paid', value: 'paid', count: counts.paid },
          { label: 'Overdue', value: 'overdue', count: counts.overdue },
        ]}
      />

      <BulkActionBar
        count={selected.length}
        busy={softDelete.isPending}
        onClear={() => setSelected([])}
        onPrint={() => window.print()}
        onDelete={async () => {
          if (!window.confirm(`Move ${selected.length} invoice(s) to Trash? Recoverable for 30 days.`)) return;
          await softDelete.mutateAsync({ ids: selected });
          setSelected([]);
        }}
      />
    </div>
  );
}
