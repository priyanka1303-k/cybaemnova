import { QueryClient } from '@tanstack/react-query';

/**
 * Smart cache invalidation helper.
 * Invalidates related query keys when a mutation affects a module.
 */
const MODULE_DEPENDENCIES: Record<string, string[][]> = {
  leads: [['leads'], ['leads-efficiency'], ['leads-heatmap'], ['investor_dashboard']],
  closures: [['closures'], ['closures-efficiency'], ['closures-heatmap'], ['investor_dashboard']],
  clients: [['clients'], ['client_contacts'], ['client_deals']],
  prospects: [['prospects'], ['ai-prospects'], ['intelligence_prospects'], ['call_lists']],
  quotations: [['quotations']],
  projects: [['projects'], ['sprints'], ['tasks']],
  tasks: [['tasks'], ['my-tasks']],
  invoices: [['invoices'], ['tenant_invoices']],
};

/**
 * Invalidate all related queries when a module entity changes.
 * Call after mutations for comprehensive cache updates.
 */
export const invalidateModuleCache = (queryClient: QueryClient, module: string) => {
  const keys = MODULE_DEPENDENCIES[module] || [[module]];
  keys.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
};

/**
 * Prefetch common data for a tenant to warm the cache on login.
 */
export const prefetchTenantData = async (
  queryClient: QueryClient,
  tenantId: string,
  fetchFns: Record<string, () => Promise<unknown>>
) => {
  const prefetchPromises = Object.entries(fetchFns).map(([key, fn]) =>
    queryClient.prefetchQuery({
      queryKey: [key, tenantId],
      queryFn: fn,
      staleTime: 5 * 60 * 1000, // 5 min for prefetched data
    })
  );
  await Promise.allSettled(prefetchPromises);
};
