import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { useTenantFilter } from '@/hooks/useTenantFilter';

/**
 * Canonical tenant-scoped query hook.
 * Automatically:
 *  - prefixes the queryKey with the active tenantId
 *  - disables the query until tenant context is ready
 *  - passes tenantId into the queryFn (never null when called)
 *
 * @example
 *   const { data } = useTenantQuery(['leads'], async (tenantId) => {
 *     const { data, error } = await supabase.from('leads')
 *       .select('*').eq('tenant_id', tenantId);
 *     if (error) throw error;
 *     return data;
 *   });
 */
export function useTenantQuery<TData = unknown, TError = Error>(
  queryKey: readonly unknown[],
  queryFn: (tenantId: string) => Promise<TData>,
  options?: Omit<UseQueryOptions<TData, TError>, 'queryKey' | 'queryFn' | 'enabled'> & {
    enabled?: boolean;
  }
) {
  const { tenantId } = useTenantFilter();
  const { enabled = true, ...rest } = options ?? {};

  return useQuery<TData, TError>({
    queryKey: [...queryKey, { tenantId }],
    queryFn: () => queryFn(tenantId as string),
    enabled: enabled && !!tenantId,
    staleTime: 60_000,
    ...rest,
  });
}
