import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Returns the set of project IDs the current user is a member of
 * (via project_assignments). Used for client-side "My Work" scope filtering.
 * RLS on project_assignments already restricts this to the user's own rows.
 */
export const useMyProjectMemberships = () => {
  const { user } = useAuth();

  const { data: projectIds = [], isLoading } = useQuery({
    queryKey: ['my_project_memberships', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_assignments')
        .select('project_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return Array.from(new Set((data || []).map((r: any) => r.project_id)));
    },
  });

  return { projectIds: new Set(projectIds), isLoading };
};
