import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SalesTeam {
  id: string;
  name: string;
  description: string | null;
  team_lead_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  custom_percentage: number | null;
  joined_at: string;
  is_active: boolean;
  created_at: string;
}

export interface TeamIncentiveRule {
  id: string;
  team_id: string;
  period_type: 'monthly' | 'quarterly' | 'yearly';
  target_type: 'revenue' | 'deals';
  target_value: number;
  incentive_type: 'percentage' | 'fixed';
  incentive_value: number;
  distribution_type: 'equal' | 'performance_weighted' | 'custom';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamIncentiveRecord {
  id: string;
  team_id: string;
  rule_id: string | null;
  period_start: string;
  period_end: string;
  target_value: number;
  achieved_value: number;
  target_met: boolean;
  total_incentive: number;
  payout_status: 'calculated' | 'approved' | 'paid';
  approved_by: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberDistribution {
  id: string;
  team_record_id: string;
  user_id: string;
  distribution_percentage: number;
  amount: number;
  created_at: string;
}

export const useTeamIncentives = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch all sales teams - cached for 5 minutes
  const { data: teams = [], isLoading: teamsLoading } = useQuery({
    queryKey: ['sales-teams'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales_teams')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as SalesTeam[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch team members - cached for 3 minutes
  const { data: teamMembers = [], isLoading: membersLoading } = useQuery({
    queryKey: ['sales-team-members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales_team_members')
        .select('*')
        .order('joined_at', { ascending: false });
      if (error) throw error;
      return data as TeamMember[];
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
  });

  // Fetch team incentive rules - cached for 5 minutes
  const { data: teamRules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['team-incentive-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_incentive_rules')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as TeamIncentiveRule[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch team incentive records - with pagination
  const { data: teamRecords = [], isLoading: recordsLoading } = useQuery({
    queryKey: ['team-incentive-records'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_incentive_records')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(100); // OPTIMIZATION: Limit records
      if (error) throw error;
      return data as TeamIncentiveRecord[];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch team member distributions - with pagination
  const { data: distributions = [], isLoading: distributionsLoading } = useQuery({
    queryKey: ['team-member-distributions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('team_member_distributions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200); // OPTIMIZATION: Limit distributions
      if (error) throw error;
      return data as TeamMemberDistribution[];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Create a new team
  const createTeam = useMutation({
    mutationFn: async (team: Omit<SalesTeam, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('sales_teams')
        .insert(team)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-teams'] });
      toast({ title: 'Team created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create team', description: error.message, variant: 'destructive' });
    },
  });

  // Update team
  const updateTeam = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SalesTeam> & { id: string }) => {
      const { data, error } = await supabase
        .from('sales_teams')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-teams'] });
      toast({ title: 'Team updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update team', description: error.message, variant: 'destructive' });
    },
  });

  // Add team member
  const addTeamMember = useMutation({
    mutationFn: async (member: Omit<TeamMember, 'id' | 'joined_at' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('sales_team_members')
        .insert(member)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-team-members'] });
      toast({ title: 'Team member added successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add team member', description: error.message, variant: 'destructive' });
    },
  });

  // Remove team member
  const removeTeamMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from('sales_team_members')
        .delete()
        .eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-team-members'] });
      toast({ title: 'Team member removed successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove team member', description: error.message, variant: 'destructive' });
    },
  });

  // Create team incentive rule
  const createTeamRule = useMutation({
    mutationFn: async (rule: Omit<TeamIncentiveRule, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('team_incentive_rules')
        .insert(rule)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-incentive-rules'] });
      toast({ title: 'Team incentive rule created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create rule', description: error.message, variant: 'destructive' });
    },
  });

  // Update team incentive rule
  const updateTeamRule = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<TeamIncentiveRule> & { id: string }) => {
      const { data, error } = await supabase
        .from('team_incentive_rules')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-incentive-rules'] });
      toast({ title: 'Team incentive rule updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update rule', description: error.message, variant: 'destructive' });
    },
  });

  // Approve team incentive
  const approveTeamIncentive = useMutation({
    mutationFn: async ({ recordId, approverId }: { recordId: string; approverId: string }) => {
      const { data, error } = await supabase
        .from('team_incentive_records')
        .update({ 
          payout_status: 'approved', 
          approved_by: approverId, 
          approved_at: new Date().toISOString() 
        })
        .eq('id', recordId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-incentive-records'] });
      toast({ title: 'Team incentive approved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve incentive', description: error.message, variant: 'destructive' });
    },
  });

  // Mark team incentive as paid
  const markTeamIncentivePaid = useMutation({
    mutationFn: async (recordId: string) => {
      const { data, error } = await supabase
        .from('team_incentive_records')
        .update({ 
          payout_status: 'paid', 
          paid_at: new Date().toISOString() 
        })
        .eq('id', recordId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-incentive-records'] });
      toast({ title: 'Team incentive marked as paid' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to mark as paid', description: error.message, variant: 'destructive' });
    },
  });

  // Get team performance
  const getTeamPerformance = (teamId: string) => {
    const records = teamRecords.filter(r => r.team_id === teamId);
    const members = teamMembers.filter(m => m.team_id === teamId && m.is_active);
    const rules = teamRules.filter(r => r.team_id === teamId && r.is_active);
    
    return {
      totalMembers: members.length,
      activeRules: rules.length,
      totalEarned: records.reduce((sum, r) => sum + r.total_incentive, 0),
      pendingApproval: records.filter(r => r.payout_status === 'calculated').length,
      records,
    };
  };

  // Get user's team distributions
  const getUserDistributions = (userId: string) => {
    return distributions.filter(d => d.user_id === userId);
  };

  return {
    teams,
    teamMembers,
    teamRules,
    teamRecords,
    distributions,
    isLoading: teamsLoading || membersLoading || rulesLoading || recordsLoading || distributionsLoading,
    createTeam,
    updateTeam,
    addTeamMember,
    removeTeamMember,
    createTeamRule,
    updateTeamRule,
    approveTeamIncentive,
    markTeamIncentivePaid,
    getTeamPerformance,
    getUserDistributions,
  };
};
