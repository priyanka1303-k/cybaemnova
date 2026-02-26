import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ProjectProfitability {
  project_id: string;
  tenant_id: string;
  project_name: string;
  estimated_budget: number;
  estimated_hours: number;
  total_minutes: number;
  billable_minutes: number;
  non_billable_minutes: number;
  total_revenue: number;
  total_cost: number;
  profit: number;
  profit_margin_percent: number;
  billable_ratio: number;
}

export const useProjectProfitability = (projectId?: string) => {
  const { user } = useAuth();

  const { data: profitability = [], isLoading } = useQuery({
    queryKey: ['project_profitability', projectId],
    queryFn: async () => {
      let query = supabase
        .from('v_project_profitability')
        .select('*');

      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as ProjectProfitability[];
    },
    enabled: !!user,
  });

  return { profitability, isLoading, single: profitability[0] };
};
