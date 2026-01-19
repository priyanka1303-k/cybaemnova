import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LeaderboardConfig {
  id: string;
  leaderboard_type: string;
  name: string;
  description: string | null;
  metric_type: string;
  period_type: string;
  is_anonymized: boolean;
  is_active: boolean;
  visibility_roles: string[];
  created_at: string;
  updated_at: string;
}

export interface Badge {
  id: string;
  badge_type: 'top_closer' | 'consistency_star' | 'team_player' | 'milestone' | 'custom';
  name: string;
  description: string | null;
  icon_url: string | null;
  criteria: Record<string, unknown>;
  points_value: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  period_reference: string | null;
  achievement_data: Record<string, unknown> | null;
  created_at: string;
}

export interface MilestoneReward {
  id: string;
  name: string;
  description: string | null;
  milestone_type: string;
  threshold_value: number;
  reward_type: 'bonus' | 'badge' | 'points' | 'custom';
  reward_value: number | null;
  badge_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserMilestoneProgress {
  id: string;
  user_id: string;
  milestone_id: string;
  current_value: number;
  achieved: boolean;
  achieved_at: string | null;
  reward_claimed: boolean;
  created_at: string;
  updated_at: string;
}

export interface GamificationSetting {
  id: string;
  setting_key: string;
  setting_value: Record<string, unknown>;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export const useGamification = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch leaderboard configurations - cached for 10 minutes (config rarely changes)
  const { data: leaderboards = [], isLoading: leaderboardsLoading } = useQuery({
    queryKey: ['leaderboard-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leaderboard_config')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as LeaderboardConfig[];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch badges - cached for 10 minutes
  const { data: badges = [], isLoading: badgesLoading } = useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .eq('is_active', true) // OPTIMIZATION: Only fetch active badges
        .order('points_value', { ascending: false });
      if (error) throw error;
      return data.map(b => ({
        ...b,
        criteria: (b.criteria as Record<string, unknown>) || {},
      })) as Badge[];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch user badges - with pagination
  const { data: userBadges = [], isLoading: userBadgesLoading } = useQuery({
    queryKey: ['user-badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*')
        .order('earned_at', { ascending: false })
        .limit(500); // OPTIMIZATION: Limit to last 500
      if (error) throw error;
      return data.map(ub => ({
        ...ub,
        achievement_data: (ub.achievement_data as Record<string, unknown>) || null,
      })) as UserBadge[];
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
  });

  // Fetch milestone rewards - cached for 10 minutes
  const { data: milestones = [], isLoading: milestonesLoading } = useQuery({
    queryKey: ['milestone-rewards'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('milestone_rewards')
        .select('*')
        .eq('is_active', true) // OPTIMIZATION: Only fetch active
        .order('threshold_value');
      if (error) throw error;
      return data as MilestoneReward[];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch user milestone progress - with pagination
  const { data: milestoneProgress = [], isLoading: progressLoading } = useQuery({
    queryKey: ['user-milestone-progress'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_milestone_progress')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(500); // OPTIMIZATION: Limit results
      if (error) throw error;
      return data as UserMilestoneProgress[];
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
  });

  // Fetch gamification settings - cached for 10 minutes (rarely changes)
  const { data: settings = [], isLoading: settingsLoading } = useQuery({
    queryKey: ['gamification-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gamification_settings')
        .select('*');
      if (error) throw error;
      return data.map(s => ({
        ...s,
        setting_value: (s.setting_value as Record<string, unknown>) || {},
      })) as GamificationSetting[];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Update leaderboard config
  const updateLeaderboard = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<LeaderboardConfig> & { id: string }) => {
      const { data, error } = await supabase
        .from('leaderboard_config')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard-config'] });
      toast({ title: 'Leaderboard updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update leaderboard', description: error.message, variant: 'destructive' });
    },
  });

  // Create badge
  const createBadge = useMutation({
    mutationFn: async (badge: Omit<Badge, 'id' | 'created_at' | 'updated_at'>) => {
      const insertData = {
        badge_type: badge.badge_type,
        name: badge.name,
        description: badge.description,
        icon_url: badge.icon_url,
        criteria: JSON.stringify(badge.criteria),
        points_value: badge.points_value,
        is_active: badge.is_active,
      };
      const { data, error } = await supabase
        .from('badges')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badges'] });
      toast({ title: 'Badge created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create badge', description: error.message, variant: 'destructive' });
    },
  });

  // Award badge to user
  const awardBadge = useMutation({
    mutationFn: async ({ userId, badgeId, periodReference, achievementData }: {
      userId: string;
      badgeId: string;
      periodReference?: string;
      achievementData?: Record<string, unknown>;
    }) => {
      const insertData = {
        user_id: userId,
        badge_id: badgeId,
        period_reference: periodReference || null,
        achievement_data: achievementData ? JSON.stringify(achievementData) : null,
      };
      const { data, error } = await supabase
        .from('user_badges')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-badges'] });
      toast({ title: 'Badge awarded successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to award badge', description: error.message, variant: 'destructive' });
    },
  });

  // Create milestone reward
  const createMilestone = useMutation({
    mutationFn: async (milestone: Omit<MilestoneReward, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('milestone_rewards')
        .insert(milestone)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestone-rewards'] });
      toast({ title: 'Milestone reward created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create milestone', description: error.message, variant: 'destructive' });
    },
  });

  // Update gamification setting
  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: Record<string, unknown> }) => {
      const { data, error } = await supabase
        .from('gamification_settings')
        .update({ setting_value: JSON.stringify(value) })
        .eq('setting_key', key)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gamification-settings'] });
      toast({ title: 'Setting updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update setting', description: error.message, variant: 'destructive' });
    },
  });

  // Helper functions
  const getSetting = (key: string): Record<string, unknown> => {
    const setting = settings.find(s => s.setting_key === key);
    return setting?.setting_value || {};
  };

  const isFeatureEnabled = (key: string): boolean => {
    const setting = getSetting(key);
    return (setting as { enabled?: boolean }).enabled ?? true;
  };

  const getUserBadgesById = (userId: string) => {
    return userBadges.filter(ub => ub.user_id === userId);
  };

  const getUserMilestoneProgress = (userId: string) => {
    return milestoneProgress.filter(mp => mp.user_id === userId);
  };

  const getTotalPoints = (userId: string): number => {
    const userBadgesList = getUserBadgesById(userId);
    return userBadgesList.reduce((total, ub) => {
      const badge = badges.find(b => b.id === ub.badge_id);
      return total + (badge?.points_value || 0);
    }, 0);
  };

  return {
    leaderboards,
    badges,
    userBadges,
    milestones,
    milestoneProgress,
    settings,
    isLoading: leaderboardsLoading || badgesLoading || userBadgesLoading || milestonesLoading || progressLoading || settingsLoading,
    updateLeaderboard,
    createBadge,
    awardBadge,
    createMilestone,
    updateSetting,
    getSetting,
    isFeatureEnabled,
    getUserBadgesById,
    getUserMilestoneProgress,
    getTotalPoints,
  };
};
