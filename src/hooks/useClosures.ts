import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useClosures = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: closures = [], isLoading, error } = useQuery({
    queryKey: ['closures'],
    queryFn: async () => {
      const { data, error } = await supabase.from('closures').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createClosure = useMutation({
    mutationFn: async (closureData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('closures')
        .insert({ ...closureData, sales_executive_id: userData.user.id, amount: 15000 })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Deal closed successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create closure', description: error.message, variant: 'destructive' });
    },
  });

  const updateClosure = useMutation({
    mutationFn: async ({ id, ...closureData }: any) => {
      const { data, error } = await supabase.from('closures').update(closureData).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Closure updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update closure', description: error.message, variant: 'destructive' });
    },
  });

  return { closures, isLoading, error, createClosure, updateClosure };
};
