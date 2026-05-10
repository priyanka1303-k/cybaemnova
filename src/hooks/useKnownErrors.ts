import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const useKnownErrors = (search?: string) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['known-errors', tenantId, search],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase.from('known_errors' as any).select('*').order('created_at', { ascending: false });
      if (search) q = q.or(`title.ilike.%${search}%,symptoms.ilike.%${search}%,ke_number.ilike.%${search}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });
};

export const useSaveKnownError = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (ke: any) => {
      const body = { ...ke, tenant_id: tenantId, created_by: ke.created_by ?? user?.id };
      if (ke.id) {
        const { error } = await supabase.from('known_errors' as any).update(body).eq('id', ke.id);
        if (error) throw error;
      } else {
        if (!body.ke_number) body.ke_number = `KE-${Date.now().toString(36).toUpperCase()}`;
        const { error } = await supabase.from('known_errors' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['known-errors'] }); toast({ title: 'Known error saved' }); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
};
