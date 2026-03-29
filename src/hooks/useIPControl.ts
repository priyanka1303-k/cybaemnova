import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';

export interface IPAccessRule {
  id: string;
  ip_address: string;
  rule_type: 'allow' | 'block';
  description: string | null;
  is_active: boolean;
  created_at: string;
  expires_at: string | null;
}

export const useIPControl = () => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['ip-access-rules', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('ip_access_rules')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as IPAccessRule[];
    },
    enabled: !!tenantId,
  });

  const addRule = useMutation({
    mutationFn: async (params: { ip_address: string; rule_type: 'allow' | 'block'; description?: string; expires_at?: string }) => {
      if (!tenantId) throw new Error('No tenant');
      const { error } = await supabase.from('ip_access_rules').insert({
        tenant_id: tenantId,
        ip_address: params.ip_address,
        rule_type: params.rule_type,
        description: params.description || null,
        created_by: user?.id,
        expires_at: params.expires_at || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ip-access-rules'] }),
  });

  const toggleRule = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('ip_access_rules')
        .update({ is_active, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ip-access-rules'] }),
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ip_access_rules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ip-access-rules'] }),
  });

  const allowedIPs = rules.filter(r => r.rule_type === 'allow' && r.is_active);
  const blockedIPs = rules.filter(r => r.rule_type === 'block' && r.is_active);

  return { rules, allowedIPs, blockedIPs, isLoading, addRule, toggleRule, deleteRule };
};
