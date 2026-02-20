import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface AIRoleAccess {
  id: string;
  tenant_id: string | null;
  role_key: string;
  ai_prospecting_enabled: boolean;
  ai_research_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface AITeamAccess {
  id: string;
  tenant_id: string | null;
  team_id: string;
  ai_prospecting_enabled: boolean;
  ai_research_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface AIUserAccess {
  id: string;
  tenant_id: string | null;
  user_id: string;
  ai_prospecting_enabled: boolean | null;
  ai_research_enabled: boolean | null;
  assigned_by: string | null;
  assigned_at: string | null;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIUsageLimit {
  id: string;
  tenant_id: string | null;
  user_id: string | null;
  team_id: string | null;
  role_key: string | null;
  limit_type: string;
  daily_ai_requests: number;
  monthly_ai_credits: number;
  current_daily_usage: number;
  current_monthly_usage: number;
  is_active: boolean;
  priority_for_hot_leads: boolean;
}

export interface AIUsageStatus {
  allowed: boolean;
  daily_remaining: number;
  monthly_remaining: number;
  daily_limit?: number;
  monthly_limit?: number;
  is_hot_lead_priority: boolean;
  reason?: string;
}

export const useAIAccessControl = () => {
  const queryClient = useQueryClient();
  const { user, role } = useAuth();

  // Fetch role-level AI access
  const { data: roleAccess = [], isLoading: roleAccessLoading } = useQuery({
    queryKey: ['ai-role-access'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_role_access')
        .select('*')
        .order('role_key');
      if (error) throw error;
      return data as AIRoleAccess[];
    },
  });

  // Fetch team-level AI access
  const { data: teamAccess = [], isLoading: teamAccessLoading } = useQuery({
    queryKey: ['ai-team-access'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_team_access')
        .select('*');
      if (error) throw error;
      return data as AITeamAccess[];
    },
  });

  // Fetch user-level AI access (own record for non-admins, all for admins)
  const { data: userAccess = [], isLoading: userAccessLoading } = useQuery({
    queryKey: ['ai-user-access', user?.id, role],
    queryFn: async () => {
      let query = supabase.from('ai_user_access').select('*');
      // Non-admins can only see their own record per RLS policy
      if (role !== 'admin') {
        query = query.eq('user_id', user?.id ?? '');
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as AIUserAccess[];
    },
    enabled: !!user,
  });

  // Fetch AI usage limits (own + role limits for non-admins)
  const { data: usageLimits = [], isLoading: usageLimitsLoading } = useQuery({
    queryKey: ['ai-usage-limits', user?.id, role],
    queryFn: async () => {
      let query = supabase.from('ai_usage_limits').select('*');
      // Non-admins only see their own user-level or role-level limits
      if (role !== 'admin') {
        query = query.or(`user_id.eq.${user?.id},role_key.eq.${role}`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as AIUsageLimit[];
    },
    enabled: !!user,
  });

  // Fetch AI access audit logs
  const { data: accessAudit = [], isLoading: auditLoading } = useQuery({
    queryKey: ['ai-access-audit'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_access_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
    enabled: role === 'admin',
  });

  // Check if current user has AI prospecting access
  const hasAIProspectingAccess = (): boolean => {
    if (!user) return false;
    if (role === 'admin') return true;

    // Check user-level override first
    const userOverride = userAccess.find(ua => ua.user_id === user.id);
    if (userOverride?.ai_prospecting_enabled === true) return true;
    if (userOverride?.ai_prospecting_enabled === false) return false;

    // Check role-level access
    const roleConfig = roleAccess.find(ra => ra.role_key === role);
    if (roleConfig?.ai_prospecting_enabled) return true;

    return false;
  };

  // Check if current user has AI research access
  const hasAIResearchAccess = (): boolean => {
    if (!user) return false;
    if (role === 'admin') return true;

    // Check user-level override first
    const userOverride = userAccess.find(ua => ua.user_id === user.id);
    if (userOverride?.ai_research_enabled === true) return true;
    if (userOverride?.ai_research_enabled === false) return false;

    // Check role-level access
    const roleConfig = roleAccess.find(ra => ra.role_key === role);
    if (roleConfig?.ai_research_enabled) return true;

    return false;
  };

  // Update role-level AI access
  const updateRoleAccess = useMutation({
    mutationFn: async ({ 
      roleKey, 
      aiProspectingEnabled, 
      aiResearchEnabled 
    }: { 
      roleKey: string; 
      aiProspectingEnabled: boolean; 
      aiResearchEnabled: boolean;
    }) => {
      const existing = roleAccess.find(ra => ra.role_key === roleKey);
      
      if (existing) {
        const { error } = await supabase
          .from('ai_role_access')
          .update({
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('ai_role_access')
          .insert({
            role_key: roleKey,
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            created_by: user?.id,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-role-access'] });
      queryClient.invalidateQueries({ queryKey: ['ai-access-audit'] });
      toast({ title: 'Role AI access updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update role access', description: error.message, variant: 'destructive' });
    },
  });

  // Update team-level AI access
  const updateTeamAccess = useMutation({
    mutationFn: async ({ 
      teamId, 
      aiProspectingEnabled, 
      aiResearchEnabled 
    }: { 
      teamId: string; 
      aiProspectingEnabled: boolean; 
      aiResearchEnabled: boolean;
    }) => {
      const existing = teamAccess.find(ta => ta.team_id === teamId);
      
      if (existing) {
        const { error } = await supabase
          .from('ai_team_access')
          .update({
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('ai_team_access')
          .insert({
            team_id: teamId,
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            created_by: user?.id,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-team-access'] });
      toast({ title: 'Team AI access updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update team access', description: error.message, variant: 'destructive' });
    },
  });

  // Update user-level AI access (assign/de-assign)
  const updateUserAccess = useMutation({
    mutationFn: async ({ 
      userId, 
      aiProspectingEnabled, 
      aiResearchEnabled,
      reason,
    }: { 
      userId: string; 
      aiProspectingEnabled: boolean | null; 
      aiResearchEnabled: boolean | null;
      reason?: string;
    }) => {
      const existing = userAccess.find(ua => ua.user_id === userId);
      
      if (existing) {
        const { error } = await supabase
          .from('ai_user_access')
          .update({
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            assigned_by: user?.id,
            assigned_at: new Date().toISOString(),
            reason,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('ai_user_access')
          .insert({
            user_id: userId,
            ai_prospecting_enabled: aiProspectingEnabled,
            ai_research_enabled: aiResearchEnabled,
            assigned_by: user?.id,
            assigned_at: new Date().toISOString(),
            reason,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-user-access'] });
      queryClient.invalidateQueries({ queryKey: ['ai-access-audit'] });
      toast({ title: 'User AI access updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update user access', description: error.message, variant: 'destructive' });
    },
  });

  // Update usage limits
  const updateUsageLimit = useMutation({
    mutationFn: async ({ 
      id,
      dailyLimit,
      monthlyLimit,
      priorityForHotLeads,
    }: { 
      id?: string;
      userId?: string;
      roleKey?: string;
      teamId?: string;
      dailyLimit: number;
      monthlyLimit: number;
      priorityForHotLeads: boolean;
    }) => {
      if (id) {
        const { error } = await supabase
          .from('ai_usage_limits')
          .update({
            daily_ai_requests: dailyLimit,
            monthly_ai_credits: monthlyLimit,
            priority_for_hot_leads: priorityForHotLeads,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-usage-limits'] });
      toast({ title: 'Usage limits updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update usage limits', description: error.message, variant: 'destructive' });
    },
  });

  // Create usage limit for role
  const createRoleUsageLimit = useMutation({
    mutationFn: async ({ 
      roleKey,
      dailyLimit,
      monthlyLimit,
      priorityForHotLeads,
    }: { 
      roleKey: string;
      dailyLimit: number;
      monthlyLimit: number;
      priorityForHotLeads: boolean;
    }) => {
      const { error } = await supabase
        .from('ai_usage_limits')
        .insert({
          role_key: roleKey,
          limit_type: 'role',
          daily_ai_requests: dailyLimit,
          monthly_ai_credits: monthlyLimit,
          priority_for_hot_leads: priorityForHotLeads,
          is_active: true,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-usage-limits'] });
      toast({ title: 'Role usage limit created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create usage limit', description: error.message, variant: 'destructive' });
    },
  });

  // Get usage status for current user
  const getCurrentUserUsageStatus = async (): Promise<AIUsageStatus> => {
    if (!user) {
      return { allowed: false, daily_remaining: 0, monthly_remaining: 0, is_hot_lead_priority: false };
    }

    try {
      const { data, error } = await supabase.rpc('get_ai_usage_status', { p_user_id: user.id });
      if (error) throw error;
      return data as unknown as AIUsageStatus;
    } catch (error) {
      console.error('Error getting AI usage status:', error);
      return { allowed: true, daily_remaining: 999, monthly_remaining: 999, is_hot_lead_priority: false };
    }
  };

  // Increment AI usage for current user
  const incrementUsage = async (): Promise<boolean> => {
    if (!user) return false;
    
    try {
      const { error } = await supabase.rpc('increment_ai_usage', { p_user_id: user.id });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['ai-usage-limits'] });
      return true;
    } catch (error) {
      console.error('Error incrementing AI usage:', error);
      return false;
    }
  };

  // Get role access config
  const getRoleAccessConfig = (roleKey: string): AIRoleAccess | undefined => {
    return roleAccess.find(ra => ra.role_key === roleKey);
  };

  // Get user access config
  const getUserAccessConfig = (userId: string): AIUserAccess | undefined => {
    return userAccess.find(ua => ua.user_id === userId);
  };

  return {
    // Data
    roleAccess,
    teamAccess,
    userAccess,
    usageLimits,
    accessAudit,
    
    // Loading states
    isLoading: roleAccessLoading || teamAccessLoading || userAccessLoading || usageLimitsLoading,
    auditLoading,
    
    // Access check functions
    hasAIProspectingAccess,
    hasAIResearchAccess,
    getRoleAccessConfig,
    getUserAccessConfig,
    
    // Mutations
    updateRoleAccess,
    updateTeamAccess,
    updateUserAccess,
    updateUsageLimit,
    createRoleUsageLimit,
    
    // Usage functions
    getCurrentUserUsageStatus,
    incrementUsage,
  };
};
