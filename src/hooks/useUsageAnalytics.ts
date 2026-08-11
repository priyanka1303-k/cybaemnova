import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

import { Json } from '@/integrations/supabase/types';

export interface UsageEvent {
  event_type: string;
  event_category?: string;
  module_name?: string;
  action?: string;
  metadata?: Json;
}

export interface UsageStats {
  activeUsers: number;
  totalLogins: number;
  featureUsage: { feature: string; count: number }[];
  moduleAdoption: { module: string; percentage: number }[];
  aiUsage: { feature: string; count: number }[];
}

export const useUsageAnalytics = () => {
  const { user } = useAuth();

  // Track usage event
  const trackEvent = useMutation({
    mutationFn: async (event: UsageEvent) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      const { error } = await supabase
        .from('usage_analytics')
        .insert([{
          user_id: user?.id,
          tenant_id: profile?.tenant_id,
          event_type: event.event_type,
          event_category: event.event_category,
          module_name: event.module_name,
          action: event.action,
          metadata: event.metadata,
          session_id: sessionStorage.getItem('session_id') || crypto.randomUUID(),
        }]);

      if (error) throw error;
    },
  });

  // Get usage statistics (admin only)
  const { data: stats, isLoading } = useQuery({
    queryKey: ['usage-stats'],
    queryFn: async () => {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Get unique active users in last 30 days
      const { data: activeUsers } = await supabase
        .from('usage_analytics')
        .select('user_id')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const uniqueUsers = new Set(activeUsers?.map(u => u.user_id) || []).size;

      // Get login count
      const { count: loginCount } = await supabase
        .from('usage_analytics')
        .select('*', { count: 'exact', head: false })
        .eq('event_type', 'login')
        .gte('created_at', thirtyDaysAgo.toISOString());

      // Get feature usage
      const { data: featureData } = await supabase
        .from('feature_usage_stats')
        .select('feature_key, usage_count')
        .gte('usage_date', thirtyDaysAgo.toISOString().split('T')[0])
        .order('usage_count', { ascending: false })
        .limit(10);

      // Get module usage
      const { data: moduleData } = await supabase
        .from('usage_analytics')
        .select('module_name')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .not('module_name', 'is', null);

      const moduleCounts: Record<string, number> = {};
      moduleData?.forEach(m => {
        if (m.module_name) {
          moduleCounts[m.module_name] = (moduleCounts[m.module_name] || 0) + 1;
        }
      });

      const totalModuleEvents = Object.values(moduleCounts).reduce((a, b) => a + b, 0);
      const moduleAdoption = Object.entries(moduleCounts).map(([module, count]) => ({
        module,
        percentage: totalModuleEvents > 0 ? Math.round((count / totalModuleEvents) * 100) : 0,
      }));

      // Get AI usage
      const { data: aiData } = await supabase
        .from('usage_analytics')
        .select('event_type')
        .eq('event_category', 'ai')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const aiCounts: Record<string, number> = {};
      aiData?.forEach(a => {
        aiCounts[a.event_type] = (aiCounts[a.event_type] || 0) + 1;
      });

      return {
        activeUsers: uniqueUsers,
        totalLogins: loginCount || 0,
        featureUsage: featureData?.map(f => ({ feature: f.feature_key, count: f.usage_count })) || [],
        moduleAdoption,
        aiUsage: Object.entries(aiCounts).map(([feature, count]) => ({ feature, count })),
      } as UsageStats;
    },
  });

  return { trackEvent, stats, isLoading };
};

// Helper to initialize session
export const initSession = () => {
  if (!sessionStorage.getItem('session_id')) {
    sessionStorage.setItem('session_id', crypto.randomUUID());
  }
};
