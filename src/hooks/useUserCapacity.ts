import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface UserCapacity {
  id: string;
  user_id: string;
  tenant_id: string;
  weekly_capacity_hours: number;
  hourly_rate: number;
  cost_rate: number;
  created_at: string;
  updated_at: string;
  user?: { full_name: string };
}

export const useUserCapacity = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: capacities = [], isLoading } = useQuery({
    queryKey: ['user_capacity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_capacity')
        .select('*, user:profiles(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as UserCapacity[];
    },
    enabled: !!user,
  });

  const upsertCapacity = useMutation({
    mutationFn: async (params: { user_id: string; weekly_capacity_hours: number; hourly_rate?: number; cost_rate?: number }) => {
      const { data, error } = await supabase
        .from('user_capacity')
        .upsert({
          user_id: params.user_id,
          weekly_capacity_hours: params.weekly_capacity_hours,
          hourly_rate: params.hourly_rate || 0,
          cost_rate: params.cost_rate || 0,
        }, { onConflict: 'user_id,tenant_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_capacity'] });
      toast({ title: 'Capacity updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update capacity', description: error.message, variant: 'destructive' });
    },
  });

  const getCapacity = (userId: string) => capacities.find(c => c.user_id === userId);

  return { capacities, isLoading, upsertCapacity, getCapacity };
};
