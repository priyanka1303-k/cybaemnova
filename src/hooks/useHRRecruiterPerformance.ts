import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';

export interface RecruiterPerformance {
  tenant_id: string;
  recruiter_id: string;
  candidates_sourced: number;
  interviews: number;
  offers: number;
  joined: number;
  rejected: number;
  conversion_rate: number;
  recruiter_name?: string;
}

export const useRecruiterPerformance = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['hr_recruiter_performance', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_recruiter_performance' as any)
        .select('*')
        .order('joined', { ascending: false });
      if (error) throw error;
      const rows = (data || []) as unknown as RecruiterPerformance[];
      const ids = rows.map(r => r.recruiter_id).filter(Boolean);
      if (ids.length === 0) return rows;
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', ids);
      const map = new Map((profiles || []).map(p => [p.id, p.full_name || p.email]));
      return rows.map(r => ({ ...r, recruiter_name: map.get(r.recruiter_id) || 'Unknown' }));
    },
    enabled: !!tenant?.id,
  });
};
