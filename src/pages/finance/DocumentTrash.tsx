/**
 * Trash & Recovery — soft-deleted finance documents
 * with restore + admin hard-delete. 30-day recovery window.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useSoftDelete, useRestoreDocuments, useHardDelete } from '@/hooks/useFinanceSoftDelete';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import PageHeader from '@/components/finance/ui/PageHeader';
import BulkActionBar from '@/components/finance/ui/BulkActionBar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { format, formatDistanceToNow, differenceInDays } from 'date-fns';
import { fmtINR } from '@/lib/finance/format';

type TableKey = 'gst_invoices' | 'quotations' | 'sales_orders';

function useTrashed(table: TableKey) {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['trash', table, tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('tenant_id', tenantId!)
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

function TrashTable({ table, label }: { table: TableKey; label: string }) {
  const { data: rows = [], isLoading } = useTrashed(table);
  const restore = useRestoreDocuments(table);
  const hardDelete = useHardDelete(table);
  const [selected, setSelected] = useState<string[]>([]);

  const numberKey = table === 'gst_invoices' ? 'invoice_number' : table === 'quotations' ? 'quotation_number' : 'order_number';
  const totalKey = table === 'gst_invoices' ? 'total_amount' : 'total_amount';

  const columns: SmartColumn<any>[] = useMemo(() => [
    { key: 'number', header: label,
      cell: r => <span className="font-mono text-[13px] font-semibold">{r[numberKey] || r.id.slice(0, 8)}</span> },
    { key: 'customer', header: 'Customer', cell: r => r.business_name || '—' },
    { key: 'total', header: 'Amount', align: 'right',
      cell: r => <span className="tabular-nums font-medium">{fmtINR(r[totalKey] || 0)}</span> },
    { key: 'deleted', header: 'Deleted',
      cell: r => (
        <div className="text-xs">
          <div>{format(new Date(r.deleted_at), 'dd MMM yyyy')}</div>
          <div className="text-muted-foreground">{formatDistanceToNow(new Date(r.deleted_at), { addSuffix: true })}</div>
        </div>
      ) },
    { key: 'reason', header: 'Reason', cell: r => <span className="text-xs text-muted-foreground">{r.deletion_reason || '—'}</span> },
    { key: 'expires', header: 'Auto-purges in', align: 'right',
      cell: r => {
        const days = 30 - differenceInDays(new Date(), new Date(r.deleted_at));
        return <span className={`tabular-nums text-xs font-semibold ${days <= 7 ? 'text-destructive' : 'text-muted-foreground'}`}>{Math.max(0, days)}d</span>;
      } },
    { key: 'actions', header: '', align: 'right',
      cell: r => (
        <div className="flex justify-end gap-1.5" onClick={e => e.stopPropagation()}>
          <Button size="sm" variant="outline" onClick={() => restore.mutate([r.id])} disabled={restore.isPending}>
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Restore
          </Button>
          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive"
            onClick={() => { if (window.confirm('Permanently delete? This cannot be undone.')) hardDelete.mutate([r.id]); }}
            disabled={hardDelete.isPending}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) },
  ], [label, numberKey, totalKey, restore, hardDelete]);

  return (
    <>
      <SmartTable
        rows={rows}
        loading={isLoading}
        rowKey={(r: any) => r.id}
        columns={columns}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        searchKeys={[numberKey as any, 'business_name'] as any}
        emptyTitle="Trash is empty"
        emptyHint="Soft-deleted records appear here for 30 days before being permanently removed."
      />
      <BulkActionBar
        count={selected.length}
        busy={restore.isPending || hardDelete.isPending}
        onClear={() => setSelected([])}
        extra={
          <Button size="sm" variant="ghost" className="gap-1.5 h-8" onClick={async () => {
            await restore.mutateAsync(selected); setSelected([]);
          }}>
            <RotateCcw className="h-3.5 w-3.5" /> Restore
          </Button>
        }
        onDelete={async () => {
          if (!window.confirm(`Permanently delete ${selected.length} record(s)? Cannot be undone.`)) return;
          await hardDelete.mutateAsync(selected);
          setSelected([]);
        }}
      />
    </>
  );
}

export default function DocumentTrash() {
  const navigate = useNavigate();
  return (
    <div className="space-y-5">
      <PageHeader
        title="Trash & Recovery"
        subtitle="Recover soft-deleted finance documents · auto-purges after 30 days"
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/finance/invoices')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
          </Button>
        }
      />
      <Tabs defaultValue="gst_invoices">
        <TabsList>
          <TabsTrigger value="gst_invoices">Invoices</TabsTrigger>
          <TabsTrigger value="quotations">Quotations</TabsTrigger>
          <TabsTrigger value="sales_orders">Sales Orders</TabsTrigger>
        </TabsList>
        <TabsContent value="gst_invoices" className="mt-4"><TrashTable table="gst_invoices" label="Invoice" /></TabsContent>
        <TabsContent value="quotations" className="mt-4"><TrashTable table="quotations" label="Quotation" /></TabsContent>
        <TabsContent value="sales_orders" className="mt-4"><TrashTable table="sales_orders" label="Sales Order" /></TabsContent>
      </Tabs>
    </div>
  );
}
