import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ProjectDeliveryRisk {
  project_id: string;
  tenant_id: string;
  project_name: string;
  project_status: string;
  total_tasks: number;
  overdue_tasks: number;
  overdue_percent: number;
  total_minutes: number;
  billable_minutes: number;
  total_revenue: number;
  total_cost: number;
  profit_margin_percent: number;
  risk_level: 'green' | 'yellow' | 'red';
}

export const useDeliveryRisk = (projectId?: string) => {
  const { user } = useAuth();

  const { data: risks = [], isLoading } = useQuery({
    queryKey: ['delivery_risk', projectId],
    queryFn: async () => {
      let query = supabase
        .from('v_project_delivery_risk')
        .select('*');

      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as ProjectDeliveryRisk[];
    },
    enabled: !!user,
    refetchInterval: 60000,
  });

  const single = projectId ? risks[0] : undefined;

  return { risks, single, isLoading };
};
