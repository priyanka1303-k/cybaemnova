import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface TeamMember {
  id: string;
  email: string;
  full_name: string;
  salary: number | null;
  pod: 'india' | 'global' | null;
  services_owned: string[] | null;
  reports_to: string | null;
  employee_status: 'active' | 'pip' | 'exit' | 'inactive' | null;
  start_date: string | null;
  employee_title: string | null;
  role: string | null;
  reports_to_name?: string;
}

export const useTeamManagement = () => {
  const queryClient = useQueryClient();

  const { data: teamMembers = [], isLoading, error } = useQuery({
    queryKey: ['founder-team'],
    queryFn: async () => {
      // Get profiles with founder fields
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name, salary, pod, services_owned, reports_to, employee_status, start_date, employee_title')
        .order('full_name');

      if (profilesError) throw profilesError;

      // Get roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Create a map for quick lookup
      const roleMap = new Map(roles?.map(r => [r.user_id, r.role]) || []);
      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      return (profiles || []).map(p => ({
        ...p,
        role: roleMap.get(p.id) || null,
        reports_to_name: p.reports_to ? nameMap.get(p.reports_to) : undefined,
      })) as TeamMember[];
    },
  });

  const updateTeamMember = useMutation({
    mutationFn: async (data: {
      id: string;
      salary?: number | null;
      pod?: 'india' | 'global' | null;
      services_owned?: string[] | null;
      reports_to?: string | null;
      employee_status?: 'active' | 'pip' | 'exit' | 'inactive' | null;
      start_date?: string | null;
      employee_title?: string | null;
    }) => {
      const { id, ...updates } = data;
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['founder-team'] });
      toast.success('Team member updated');
    },
    onError: (error) => {
      toast.error('Failed to update team member: ' + error.message);
    },
  });

  return {
    teamMembers,
    isLoading,
    error,
    updateTeamMember,
  };
};
