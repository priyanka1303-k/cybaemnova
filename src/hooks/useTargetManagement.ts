import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export type TargetType = 'revenue' | 'leads' | 'closures' | 'pipeline_value' | 'mrr' | 'renewals' | 'lead_generation' | 'mql' | 'conversion_rate' | 'campaign_leads' | 'cost_per_lead';
export type TargetLevel = 'person' | 'service' | 'pod';

export interface PerformanceTarget {
  id: string;
  target_level: TargetLevel;
  target_type: TargetType;
  user_id: string | null;
  service_id: string | null;
  pod: 'india' | 'global' | null;
  target_month: string;
  target_value: number;
  is_locked: boolean;
  locked_at: string | null;
  locked_by: string | null;
  notes: string | null;
  created_at: string;
  user_name?: string;
  service_name?: string;
}

export const useTargetManagement = (targetMonth?: string) => {
  const queryClient = useQueryClient();
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';

  const { data: targets = [], isLoading, error } = useQuery({
    queryKey: ['founder-targets', targetMonth, user?.id, role],
    queryFn: async () => {
      let query = supabase
        .from('performance_targets')
        .select('*')
        .order('target_level')
        .order('target_type');

      if (targetMonth) {
        query = query.eq('target_month', targetMonth);
      }

      // Non-admins only see their own person-level targets (belt-and-suspenders on top of RLS)
      if (!isAdmin && user?.id) {
        query = query.eq('user_id', user.id).eq('target_level', 'person');
      }

      const { data, error } = await query;
      if (error) throw error;

      // Get user names for person-level targets
      const userIds = data?.filter(t => t.user_id).map(t => t.user_id) || [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      // Get service names
      const serviceIds = data?.filter(t => t.service_id).map(t => t.service_id) || [];
      const { data: services } = await supabase
        .from('services')
        .select('id, name')
        .in('id', serviceIds);

      const serviceMap = new Map(services?.map(s => [s.id, s.name]) || []);

      return (data || []).map(t => ({
        ...t,
        user_name: t.user_id ? nameMap.get(t.user_id) : undefined,
        service_name: t.service_id ? serviceMap.get(t.service_id) : undefined,
      })) as PerformanceTarget[];
    },
    enabled: !!user,
  });

  const createTarget = useMutation({
    mutationFn: async (data: Omit<PerformanceTarget, 'id' | 'created_at' | 'user_name' | 'service_name' | 'locked_at' | 'locked_by' | 'is_locked'>) => {
      const { error } = await supabase
        .from('performance_targets')
        .insert(data);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['founder-targets'] });
      toast.success('Target created');
    },
    onError: (error) => {
      toast.error('Failed to create target: ' + error.message);
    },
  });

  const updateTarget = useMutation({
    mutationFn: async (data: { id: string; target_value: number; notes?: string }) => {
      const { id, ...updates } = data;
      const { error } = await supabase
        .from('performance_targets')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['founder-targets'] });
      toast.success('Target updated');
    },
    onError: (error) => {
      toast.error('Failed to update target: ' + error.message);
    },
  });

  const lockTarget = useMutation({
    mutationFn: async (targetId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('performance_targets')
        .update({
          is_locked: true,
          locked_at: new Date().toISOString(),
          locked_by: user?.id,
        })
        .eq('id', targetId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['founder-targets'] });
      toast.success('Target locked');
    },
    onError: (error) => {
      toast.error('Failed to lock target: ' + error.message);
    },
  });

  const deleteTarget = useMutation({
    mutationFn: async (targetId: string) => {
      const { error } = await supabase
        .from('performance_targets')
        .delete()
        .eq('id', targetId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['founder-targets'] });
      toast.success('Target deleted');
    },
    onError: (error) => {
      toast.error('Failed to delete target: ' + error.message);
    },
  });

  return {
    targets,
    isLoading,
    error,
    createTarget,
    updateTarget,
    lockTarget,
    deleteTarget,
  };
};

export const TARGET_TYPE_LABELS: Record<TargetType, string> = {
  revenue: 'Revenue',
  leads: 'Leads',
  closures: 'Closures',
  pipeline_value: 'Pipeline Value',
  mrr: 'MRR',
  renewals: 'Renewals',
  lead_generation: 'Lead Generation',
  mql: 'Marketing Qualified Leads',
  conversion_rate: 'Conversion Rate',
  campaign_leads: 'Campaign Leads',
  cost_per_lead: 'Cost Per Lead',
};

export const TARGET_LEVEL_LABELS: Record<TargetLevel, string> = {
  person: 'Person',
  service: 'Service',
  pod: 'Pod',
};
