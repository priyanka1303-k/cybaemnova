import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';

/**
 * Hook for managing encrypted sensitive fields (PII).
 * Uses pgcrypto symmetric encryption at the database level.
 * 
 * NOTE: The encryption key should be stored as a secret, not hardcoded.
 * This hook provides the interface; the actual encrypt/decrypt happens via
 * database functions `encrypt_sensitive` and `decrypt_sensitive`.
 */
export const useEncryptedFields = (entityType: string, entityId?: string) => {
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();

  const { data: encryptedFields = [], isLoading } = useQuery({
    queryKey: ['encrypted-fields', entityType, entityId, tenantId],
    queryFn: async () => {
      if (!entityId || !tenantId) return [];
      const { data, error } = await supabase
        .from('encrypted_fields')
        .select('id, field_key, created_at, updated_at')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .eq('tenant_id', tenantId);

      if (error) throw error;
      return data || [];
    },
    enabled: !!entityId && !!tenantId,
  });

  const storeEncrypted = useMutation({
    mutationFn: async (params: { fieldKey: string; value: string; entityId: string }) => {
      if (!tenantId) throw new Error('No tenant');

      // Use upsert to store the encrypted value via the DB function
      const { error } = await supabase.rpc('encrypt_and_store_field' as any, {
        p_tenant_id: tenantId,
        p_entity_type: entityType,
        p_entity_id: params.entityId,
        p_field_key: params.fieldKey,
        p_plain_value: params.value,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['encrypted-fields', entityType, entityId] });
    },
  });

  return {
    encryptedFields,
    isLoading,
    storeEncrypted,
    /** List of field keys that are encrypted for this entity */
    encryptedFieldKeys: encryptedFields.map(f => f.field_key),
  };
};
