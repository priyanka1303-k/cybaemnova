import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  branch_id: string | null;
  branch_name: string | null;
  monthly_deals_count: number;
  today_deals_count: number;
  monthly_leads_count: number;
  today_calls_count: number;
  daily_target_met: boolean;
  rank?: number;
}

export const useLeaderboard = () => {
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';

  const { data: leaderboard = [], isLoading, error } = useQuery({
    queryKey: ['performance-leaderboard'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('performance_leaderboard')
        .select('*');

      if (error) throw error;

      // Add rank and optionally anonymize names for non-admin users
      const rankedData = (data || []).map((entry, index) => ({
        ...entry,
        rank: index + 1,
        // Anonymize names for non-admin (show initials only) unless it's the current user
        full_name: isAdmin || entry.user_id === user?.id 
          ? entry.full_name 
          : getAnonymizedName(entry.full_name, index + 1),
      })) as LeaderboardEntry[];

      return rankedData;
    },
    enabled: !!user,
  });

  // Get current user's position
  const myPosition = leaderboard.find(e => e.user_id === user?.id);
  const myRank = myPosition?.rank || null;

  return {
    leaderboard,
    myRank,
    myPosition,
    isLoading,
    error,
    isAdmin,
  };
};

// Helper to create anonymized display names
function getAnonymizedName(fullName: string, rank: number): string {
  if (!fullName) return `Sales Rep #${rank}`;
  const parts = fullName.trim().split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}.${parts[parts.length - 1][0]}.`;
  }
  return `${fullName[0]}.`;
}
