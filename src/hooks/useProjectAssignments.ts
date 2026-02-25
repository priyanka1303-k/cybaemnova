import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface ProjectAssignment {
  id: string;
  tenant_id: string;
  project_id: string;
  user_id: string;
  assigned_by: string | null;
  assigned_at: string;
  profile?: { full_name: string; avatar_url: string | null };
}

export const useProjectAssignments = (projectId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ['project_assignments', projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from('project_assignments')
        .select('*')
        .eq('project_id', projectId)
        .order('assigned_at', { ascending: true });
      if (error) throw error;

      // Fetch profile names for assigned users
      const userIds = (data || []).map(a => a.user_id);
      if (userIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      return (data || []).map(a => ({
        ...a,
        profile: profileMap.get(a.user_id) || { full_name: 'Unknown', avatar_url: null },
      })) as ProjectAssignment[];
    },
    enabled: !!projectId && !!user,
  });

  const assignUsers = useMutation({
    mutationFn: async ({ projectId, userIds, tenantId }: { projectId: string; userIds: string[]; tenantId: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get existing assignments
      const { data: existing } = await supabase
        .from('project_assignments')
        .select('user_id')
        .eq('project_id', projectId);

      const existingIds = new Set((existing || []).map(e => e.user_id));
      const newIds = new Set(userIds);

      // Users to add
      const toAdd = userIds.filter(id => !existingIds.has(id));
      // Users to remove
      const toRemove = [...existingIds].filter(id => !newIds.has(id));

      if (toAdd.length > 0) {
        const rows = toAdd.map(uid => ({
          project_id: projectId,
          user_id: uid,
          tenant_id: tenantId,
          assigned_by: userData.user!.id,
        }));
        const { error } = await supabase.from('project_assignments').insert(rows);
        if (error) throw error;
      }

      if (toRemove.length > 0) {
        const { error } = await supabase
          .from('project_assignments')
          .delete()
          .eq('project_id', projectId)
          .in('user_id', toRemove);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_assignments'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Project assignments updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update assignments', description: error.message, variant: 'destructive' });
    },
  });

  const assignedUserIds = assignments.map(a => a.user_id);

  return { assignments, assignedUserIds, isLoading, assignUsers };
};
