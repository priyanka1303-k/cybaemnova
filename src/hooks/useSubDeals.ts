import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export interface SubDeal {
  id: string;
  tenant_id: string;
  parent_deal_id: string;
  name: string;
  amount: number;
  currency: string;
  status: string;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useSubDeals = (parentDealId: string | null) => {
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: subDeals = [], isLoading } = useQuery({
    queryKey: ['sub-deals', parentDealId],
    enabled: !!parentDealId && !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sub_deals')
        .select('*')
        .eq('parent_deal_id', parentDealId!)
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as SubDeal[];
    },
  });

  const totalAmount = subDeals.reduce((sum, sd) => sum + (sd.amount || 0), 0);

  const addSubDeal = useMutation({
    mutationFn: async (input: { name: string; amount: number; currency?: string; status?: string; description?: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase.from('sub_deals').insert({
        tenant_id: tenantId!,
        parent_deal_id: parentDealId!,
        name: input.name,
        amount: input.amount,
        currency: input.currency || 'INR',
        status: input.status || 'active',
        description: input.description || null,
        created_by: userData.user?.id || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sub-deals', parentDealId] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      toast({ title: 'Sub-deal added' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to add sub-deal', description: err.message, variant: 'destructive' });
    },
  });

  const updateSubDeal = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; amount?: number; status?: string; description?: string }) => {
      const { error } = await supabase.from('sub_deals').update({ ...updates, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sub-deals', parentDealId] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      toast({ title: 'Sub-deal updated' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to update', description: err.message, variant: 'destructive' });
    },
  });

  const deleteSubDeal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('sub_deals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sub-deals', parentDealId] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      toast({ title: 'Sub-deal deleted' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to delete', description: err.message, variant: 'destructive' });
    },
  });

  return { subDeals, isLoading, totalAmount, addSubDeal, updateSubDeal, deleteSubDeal };
};
