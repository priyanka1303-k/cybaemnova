import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';

export interface DeliveryTeam {
  id: string;
  tenant_id: string;
  team_name: string;
  team_type: string;
  description: string | null;
  lead_user_id: string | null;
  is_active: boolean;
  created_at: string;
  member_count?: number;
  lead_name?: string;
}

export interface DeliveryTeamMember {
  id: string;
  tenant_id: string;
  team_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  is_active: boolean;
  user_name?: string;
  user_email?: string;
}

export const useDeliveryTeams = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ['delivery-teams'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_teams')
        .select('*')
        .eq('is_active', true)
        .order('team_name');
      if (error) throw error;

      // Get member counts and lead names
      const teamIds = (data || []).map(t => t.id);
      const { data: members } = await supabase
        .from('delivery_team_members')
        .select('team_id, user_id')
        .in('team_id', teamIds)
        .eq('is_active', true);

      const leadIds = (data || []).filter(t => t.lead_user_id).map(t => t.lead_user_id!);
      const { data: leads } = leadIds.length > 0
        ? await supabase.from('profiles').select('id, full_name').in('id', leadIds)
        : { data: [] };

      const countMap = new Map<string, number>();
      (members || []).forEach(m => countMap.set(m.team_id, (countMap.get(m.team_id) || 0) + 1));
      const leadMap = new Map((leads || []).map(l => [l.id, l.full_name]));

      return (data || []).map(t => ({
        ...t,
        member_count: countMap.get(t.id) || 0,
        lead_name: t.lead_user_id ? leadMap.get(t.lead_user_id) : undefined,
      })) as DeliveryTeam[];
    },
    enabled: !!tenant,
  });

  const { data: teamMembers = [], isLoading: membersLoading } = useQuery({
    queryKey: ['delivery-team-members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_team_members')
        .select('*')
        .eq('is_active', true);
      if (error) throw error;

      const userIds = [...new Set((data || []).map(m => m.user_id))];
      const { data: profiles } = userIds.length > 0
        ? await supabase.from('profiles').select('id, full_name, email').in('id', userIds)
        : { data: [] };

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      return (data || []).map(m => ({
        ...m,
        user_name: profileMap.get(m.user_id)?.full_name || '',
        user_email: profileMap.get(m.user_id)?.email || '',
      })) as DeliveryTeamMember[];
    },
    enabled: !!tenant,
  });

  const createTeam = useMutation({
    mutationFn: async (team: Partial<DeliveryTeam>) => {
      const { data, error } = await supabase
        .from('delivery_teams')
        .insert({ ...team, tenant_id: tenant!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-teams'] });
      toast.success('Team created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addMember = useMutation({
    mutationFn: async (member: { team_id: string; user_id: string; role: string }) => {
      const { data, error } = await supabase
        .from('delivery_team_members')
        .insert({ ...member, tenant_id: tenant!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-teams'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-team-members'] });
      toast.success('Member added');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('delivery_team_members')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-teams'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-team-members'] });
      toast.success('Member removed');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { teams, teamMembers, isLoading, membersLoading, createTeam, addMember, removeMember };
};
