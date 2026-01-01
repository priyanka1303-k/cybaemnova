import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Industry {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export const useIndustries = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: industries = [], isLoading, error } = useQuery({
    queryKey: ['industries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('industries')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data as Industry[];
    },
  });

  const createIndustry = useMutation({
    mutationFn: async (industryData: { name: string; description?: string }) => {
      const { data, error } = await supabase
        .from('industries')
        .insert([industryData])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industries'] });
      toast({ title: 'Industry created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create industry', description: error.message, variant: 'destructive' });
    },
  });

  const updateIndustry = useMutation({
    mutationFn: async ({ id, ...industryData }: Partial<Industry> & { id: string }) => {
      const { data, error } = await supabase
        .from('industries')
        .update(industryData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industries'] });
      toast({ title: 'Industry updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update industry', description: error.message, variant: 'destructive' });
    },
  });

  const deleteIndustry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('industries')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industries'] });
      toast({ title: 'Industry deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete industry', description: error.message, variant: 'destructive' });
    },
  });

  return { industries, isLoading, error, createIndustry, updateIndustry, deleteIndustry };
};
