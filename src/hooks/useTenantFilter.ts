import { useTenant } from '@/contexts/TenantContext';

/**
 * Utility hook for tenant isolation.
 * Returns tenantId and a helper to apply tenant_id eq filter to any Supabase query.
 */
export const useTenantFilter = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id ?? null;

  /**
   * Apply .eq('tenant_id', tenantId) to a Supabase query builder.
   * Returns null if no tenant context (caller should skip the query).
   */
  const applyTenantFilter = <T extends { eq: (col: string, val: string) => T }>(query: T): T | null => {
    if (!tenantId) return null;
    return query.eq('tenant_id', tenantId);
  };

  return { tenantId, applyTenantFilter };
};
