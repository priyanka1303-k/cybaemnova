import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';

const sb = supabase as any;

// Generic list hook factory
function useTenantList<T>(table: string, orderCol = 'created_at') {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: [table, tenantId],
    queryFn: async () => {
      if (!tenantId) return [] as T[];
      const { data, error } = await sb.from(table).select('*').eq('tenant_id', tenantId).order(orderCol, { ascending: false });
      if (error) throw error;
      return (data || []) as T[];
    },
    enabled: !!tenantId,
  });
}

function useTenantUpsert(table: string, label: string) {
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (payload: any) => {
      if (!tenantId) throw new Error('No tenant');
      const { data: { user } } = await supabase.auth.getUser();
      const row = { ...payload, tenant_id: tenantId, created_by: payload.created_by ?? user?.id };
      const { data, error } = payload.id
        ? await sb.from(table).update(row).eq('id', payload.id).eq('tenant_id', tenantId).select().single()
        : await sb.from(table).insert(row).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      toast({ title: `${label} saved` });
    },
    onError: (e: any) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });
}

function useTenantDelete(table: string, label: string) {
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!tenantId) throw new Error('No tenant');
      const { error } = await sb.from(table).delete().eq('id', id).eq('tenant_id', tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      toast({ title: `${label} deleted` });
    },
    onError: (e: any) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });
}

// Subscriptions
export const useSubscriptionPlans = () => useTenantList<any>('subscription_plans');
export const useSaveSubscriptionPlan = () => useTenantUpsert('subscription_plans', 'Plan');
export const useDeleteSubscriptionPlan = () => useTenantDelete('subscription_plans', 'Plan');

export const useSubscriptions = () => useTenantList<any>('subscriptions');
export const useSaveSubscription = () => useTenantUpsert('subscriptions', 'Subscription');
export const useDeleteSubscription = () => useTenantDelete('subscriptions', 'Subscription');

// Recurring schedules
export const useRecurringSchedules = () => useTenantList<any>('recurring_schedules');
export const useSaveRecurringSchedule = () => useTenantUpsert('recurring_schedules', 'Schedule');
export const useDeleteRecurringSchedule = () => useTenantDelete('recurring_schedules', 'Schedule');

// Proforma
export const useProformaInvoices = () => useTenantList<any>('proforma_invoices');
export const useSaveProforma = () => useTenantUpsert('proforma_invoices', 'Proforma');
export const useDeleteProforma = () => useTenantDelete('proforma_invoices', 'Proforma');

// Credit Notes
export const useCreditNotes = () => useTenantList<any>('credit_notes');
export const useSaveCreditNote = () => useTenantUpsert('credit_notes', 'Credit Note');
export const useDeleteCreditNote = () => useTenantDelete('credit_notes', 'Credit Note');

// Expenses
export const useExpenses = () => useTenantList<any>('expenses', 'expense_date');
export const useSaveExpense = () => useTenantUpsert('expenses', 'Expense');
export const useDeleteExpense = () => useTenantDelete('expenses', 'Expense');
export const useExpenseCategories = () => useTenantList<any>('expense_categories', 'name');
export const useSaveExpenseCategory = () => useTenantUpsert('expense_categories', 'Category');
export const useDeleteExpenseCategory = () => useTenantDelete('expense_categories', 'Category');

// Tax rates
export const useTaxRates = () => useTenantList<any>('tax_rates', 'name');
export const useSaveTaxRate = () => useTenantUpsert('tax_rates', 'Tax Rate');
export const useDeleteTaxRate = () => useTenantDelete('tax_rates', 'Tax Rate');

// Portal tokens
export const usePortalTokens = () => useTenantList<any>('customer_portal_tokens');
export const useSavePortalToken = () => useTenantUpsert('customer_portal_tokens', 'Portal Access');
export const useDeletePortalToken = () => useTenantDelete('customer_portal_tokens', 'Portal Access');
