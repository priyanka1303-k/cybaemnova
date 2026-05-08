import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';

export const useFinanceQuotations = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['finance-quotations', tenantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('quotations')
        .select('id, formatted_number, quotation_number, business_name, contact_person, total_amount, status, valid_till, created_at, client_id')
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });
};

export const useFinanceQuotation = (id?: string) => {
  return useQuery({
    queryKey: ['finance-quotation', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await (supabase as any)
        .from('quotations')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
};

export const useSaveFinanceQuotation = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: any }) => {
      if (id) {
        const { data, error } = await (supabase as any)
          .from('quotations')
          .update(payload)
          .eq('id', id)
          .select('id')
          .single();
        if (error) throw error;
        return data.id as string;
      }
      const { data, error } = await (supabase as any)
        .from('quotations')
        .insert({ ...payload, tenant_id: tenantId, created_by: user?.id })
        .select('id')
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['finance-quotations'] });
      qc.invalidateQueries({ queryKey: ['finance-quotation'] });
    },
  });
};
