import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface JobOpeningAssignment {
  id: string;
  tenant_id: string;
  job_opening_id: string;
  user_id: string;
  assigned_by: string | null;
  assigned_at: string;
  full_name?: string;
}

export const useJobOpeningAssignments = (jobOpeningId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryKey = ['job_opening_assignments', jobOpeningId];

  const { data: assignments = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!jobOpeningId) return [];
      const { data, error } = await supabase
        .from('job_opening_assignments' as any)
        .select('*')
        .eq('job_opening_id', jobOpeningId)
        .order('assigned_at', { ascending: true });
      if (error) throw error;
      if (!data || data.length === 0) return [];

      const userIds = (data as any[]).map((a: any) => a.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const profileMap: Record<string, string> = {};
      (profiles || []).forEach((p: any) => { profileMap[p.id] = p.full_name; });

      return (data as any[]).map((a: any) => ({
        ...a,
        full_name: profileMap[a.user_id] || 'Unknown',
      })) as JobOpeningAssignment[];
    },
    enabled: !!jobOpeningId && !!user,
  });

  const assignUser = useMutation({
    mutationFn: async (userId: string) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const { error } = await supabase.from('job_opening_assignments' as any).insert([{
        job_opening_id: jobOpeningId!,
        user_id: userId,
        assigned_by: user!.id,
        tenant_id: profile?.tenant_id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['job_opening_assignments_all'] });
      toast({ title: 'User assigned to job opening' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign user', description: error.message, variant: 'destructive' });
    },
  });

  const removeAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase.from('job_opening_assignments' as any).delete().eq('id', assignmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['job_opening_assignments_all'] });
      toast({ title: 'User removed from job opening' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove user', description: error.message, variant: 'destructive' });
    },
  });

  const assignedUserIds = assignments.map(a => a.user_id);

  return { assignments, assignedUserIds, isLoading, assignUser, removeAssignment };
};

/** Fetch all job assignments for the current user (for dashboard "My Jobs") */
export const useMyJobAssignments = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['job_opening_assignments_all', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('job_opening_assignments' as any)
        .select('*')
        .eq('user_id', user.id);
      if (error) throw error;
      return (data || []) as unknown as { job_opening_id: string }[];
    },
    enabled: !!user,
  });
};
