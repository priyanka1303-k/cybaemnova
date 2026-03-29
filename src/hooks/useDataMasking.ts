import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';
import { useCallback, useMemo } from 'react';

interface MaskingRule {
  id: string;
  entity_type: string;
  field_key: string;
  masking_type: string;
  roles_exempt: string[];
  is_active: boolean;
}

/** Apply masking to a value based on type */
const applyMask = (value: string | null | undefined, maskType: string): string => {
  if (!value) return '•••••';
  switch (maskType) {
    case 'full':
      return '•'.repeat(value.length);
    case 'email': {
      const [local, domain] = value.split('@');
      if (!domain) return '•••@•••';
      return `${local?.[0] || '•'}${'•'.repeat(Math.max(0, (local?.length || 1) - 1))}@${domain}`;
    }
    case 'phone':
      return value.replace(/\d(?=\d{4})/g, '•');
    case 'partial':
    default:
      if (value.length <= 4) return '•'.repeat(value.length);
      return '•'.repeat(value.length - 4) + value.slice(-4);
  }
};

export const useDataMasking = (entityType?: string) => {
  const { role, roles: authRoles } = useAuth();
  const { tenantId } = useTenantFilter();

  const { data: rules = [] } = useQuery({
    queryKey: ['data-masking-rules', tenantId, entityType],
    queryFn: async () => {
      if (!tenantId) return [];
      let query = supabase
        .from('data_masking_rules')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('is_active', true);

      if (entityType) query = query.eq('entity_type', entityType);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as MaskingRule[];
    },
    enabled: !!tenantId,
  });

  const userRoles = useMemo(() => {
    const r = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return r as string[];
  }, [authRoles, role]);

  /** Check if current user is exempt from masking for a given field */
  const isExempt = useCallback((fieldKey: string, entity?: string): boolean => {
    const rule = rules.find(r =>
      r.field_key === fieldKey && (!entity || r.entity_type === entity)
    );
    if (!rule) return true; // No rule = no masking
    return rule.roles_exempt.some(exemptRole => userRoles.includes(exemptRole));
  }, [rules, userRoles]);

  /** Get masked value for a field */
  const maskValue = useCallback((fieldKey: string, value: string | null | undefined, entity?: string): string => {
    if (isExempt(fieldKey, entity)) return value || '';
    const rule = rules.find(r =>
      r.field_key === fieldKey && (!entity || r.entity_type === entity)
    );
    if (!rule) return value || '';
    return applyMask(value, rule.masking_type);
  }, [rules, isExempt]);

  /** Convenience: check if a field should be masked for current user */
  const isMasked = useCallback((fieldKey: string, entity?: string): boolean => {
    return !isExempt(fieldKey, entity);
  }, [isExempt]);

  return { maskValue, isMasked, isExempt, rules };
};
