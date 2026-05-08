/**
 * Soft-delete + restore + hard-delete operations for finance documents.
 * Currently wired for `gst_invoices`, `quotations`, `sales_orders` —
 * tables share the same shape (deleted_at / deleted_by / deletion_reason).
 *
 * Hard-delete is gated server-side by RLS (admins only) — this hook just
 * fires the request and reports the result.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logDocumentAction, type DocumentActionType } from '@/lib/finance/documentAudit';
import { useTenantFilter } from '@/hooks/useTenantFilter';

type FinanceTable = 'gst_invoices' | 'quotations' | 'sales_orders';

const DOC_TYPE_BY_TABLE: Record<FinanceTable, string> = {
  gst_invoices: 'tax_invoice',
  quotations: 'quotation',
  sales_orders: 'sales_order',
};

const QUERY_KEYS_BY_TABLE: Record<FinanceTable, string[][]> = {
  gst_invoices: [['gst_invoices'], ['gst_invoice']],
  quotations: [['quotations'], ['quotation']],
  sales_orders: [['sales_orders'], ['sales_order']],
};

function invalidate(qc: ReturnType<typeof useQueryClient>, table: FinanceTable) {
  for (const k of QUERY_KEYS_BY_TABLE[table]) qc.invalidateQueries({ queryKey: k });
}

export function useSoftDelete(table: FinanceTable) {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async ({ ids, reason }: { ids: string[]; reason?: string }) => {
      if (!ids.length) return 0;
      const { data: u } = await supabase.auth.getUser();
      const { error, count } = await supabase
        .from(table)
        // deleted_at / deleted_by / deletion_reason added in migration
        .update({
          deleted_at: new Date().toISOString(),
          deleted_by: u.user?.id ?? null,
          deletion_reason: reason ?? null,
        } as never, { count: 'exact' })
        .in('id', ids);
      if (error) throw error;
      if (tenantId) {
        await Promise.all(
          ids.map((id) =>
            logDocumentAction({
              tenantId,
              docType: DOC_TYPE_BY_TABLE[table],
              docId: id,
              action: ids.length > 1 ? ('bulk_delete' as DocumentActionType) : 'soft_delete',
              metadata: { reason: reason ?? null },
            }),
          ),
        );
      }
      return count ?? ids.length;
    },
    onSuccess: (n) => {
      invalidate(qc, table);
      toast.success(`Moved ${n} record${n === 1 ? '' : 's'} to Trash`, {
        description: 'Recoverable for 30 days from the Trash view.',
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRestoreDocuments(table: FinanceTable) {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length) return 0;
      const { error, count } = await supabase
        .from(table)
        .update({ deleted_at: null, deleted_by: null, deletion_reason: null } as never, { count: 'exact' })
        .in('id', ids);
      if (error) throw error;
      if (tenantId) {
        await Promise.all(
          ids.map((id) =>
            logDocumentAction({
              tenantId,
              docType: DOC_TYPE_BY_TABLE[table],
              docId: id,
              action: 'restore',
            }),
          ),
        );
      }
      return count ?? ids.length;
    },
    onSuccess: (n) => {
      invalidate(qc, table);
      toast.success(`Restored ${n} record${n === 1 ? '' : 's'}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useHardDelete(table: FinanceTable) {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length) return 0;
      const { error, count } = await supabase
        .from(table)
        .delete({ count: 'exact' })
        .in('id', ids);
      if (error) throw error;
      if (tenantId) {
        await Promise.all(
          ids.map((id) =>
            logDocumentAction({
              tenantId,
              docType: DOC_TYPE_BY_TABLE[table],
              docId: id,
              action: 'hard_delete',
            }),
          ),
        );
      }
      return count ?? ids.length;
    },
    onSuccess: (n) => {
      invalidate(qc, table);
      toast.success(`Permanently deleted ${n} record${n === 1 ? '' : 's'}`);
    },
    onError: (e: Error) => toast.error(e.message ?? 'Hard delete is restricted to administrators.'),
  });
}
