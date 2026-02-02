import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Json } from '@/integrations/supabase/types';

export interface SearchAnalyticsEntry {
  id: string;
  user_id: string | null;
  search_query: string;
  search_module: string | null;
  filters_applied: Record<string, any>;
  result_count: number;
  no_results: boolean;
  search_type: string;
  created_at: string;
}

export interface SearchInsights {
  totalSearches: number;
  uniqueUsers: number;
  topSearchTerms: { term: string; count: number }[];
  topModules: { module: string; count: number }[];
  noResultSearches: { term: string; count: number }[];
  mostUsedFilters: { filter: string; count: number }[];
  searchesByDay: { date: string; count: number }[];
  searchTypeBreakdown: { type: string; count: number }[];
}

export const useSearchAnalytics = () => {
  const { user } = useAuth();

  // Track a search event
  const trackSearch = useMutation({
    mutationFn: async ({
      query,
      module,
      filters = {},
      resultCount = 0,
      searchType = 'inline',
    }: {
      query: string;
      module?: string;
      filters?: Record<string, any>;
      resultCount?: number;
      searchType?: 'inline' | 'global' | 'ai_smart';
    }) => {
      if (!user?.id || !query.trim()) return;

      const insertData: {
        user_id: string;
        search_query: string;
        search_module: string | null;
        filters_applied: Json;
        result_count: number;
        no_results: boolean;
        search_type: string;
      } = {
        user_id: user.id,
        search_query: query.toLowerCase().trim(),
        search_module: module || null,
        filters_applied: filters as Json,
        result_count: resultCount,
        no_results: resultCount === 0,
        search_type: searchType,
      };

      const { error } = await supabase
        .from('search_analytics')
        .insert(insertData);

      if (error) console.error('Failed to track search:', error);
    },
  });

  // Fetch search insights (admin only)
  const { data: insights, isLoading: isLoadingInsights, refetch: refetchInsights } = useQuery({
    queryKey: ['search-insights'],
    queryFn: async (): Promise<SearchInsights> => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Fetch all analytics data
      const { data: analyticsData, error } = await supabase
        .from('search_analytics')
        .select('*')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;

      const data = analyticsData as SearchAnalyticsEntry[];

      // Calculate insights
      const totalSearches = data.length;
      const uniqueUsers = new Set(data.map(d => d.user_id)).size;

      // Top search terms
      const termCounts: Record<string, number> = {};
      data.forEach(d => {
        const term = d.search_query;
        if (term && !term.startsWith('smart_filter:')) {
          termCounts[term] = (termCounts[term] || 0) + 1;
        }
      });
      const topSearchTerms = Object.entries(termCounts)
        .map(([term, count]) => ({ term, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Top modules
      const moduleCounts: Record<string, number> = {};
      data.forEach(d => {
        if (d.search_module) {
          moduleCounts[d.search_module] = (moduleCounts[d.search_module] || 0) + 1;
        }
      });
      const topModules = Object.entries(moduleCounts)
        .map(([module, count]) => ({ module, count }))
        .sort((a, b) => b.count - a.count);

      // No result searches
      const noResultCounts: Record<string, number> = {};
      data.filter(d => d.no_results).forEach(d => {
        noResultCounts[d.search_query] = (noResultCounts[d.search_query] || 0) + 1;
      });
      const noResultSearches = Object.entries(noResultCounts)
        .map(([term, count]) => ({ term, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Most used filters
      const filterCounts: Record<string, number> = {};
      data.forEach(d => {
        const filters = d.filters_applied || {};
        Object.keys(filters).forEach(key => {
          filterCounts[key] = (filterCounts[key] || 0) + 1;
        });
      });
      const mostUsedFilters = Object.entries(filterCounts)
        .map(([filter, count]) => ({ filter, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Searches by day
      const dayCounts: Record<string, number> = {};
      data.forEach(d => {
        const date = d.created_at.split('T')[0];
        dayCounts[date] = (dayCounts[date] || 0) + 1;
      });
      const searchesByDay = Object.entries(dayCounts)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Search type breakdown
      const typeCounts: Record<string, number> = {};
      data.forEach(d => {
        typeCounts[d.search_type] = (typeCounts[d.search_type] || 0) + 1;
      });
      const searchTypeBreakdown = Object.entries(typeCounts)
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count);

      return {
        totalSearches,
        uniqueUsers,
        topSearchTerms,
        topModules,
        noResultSearches,
        mostUsedFilters,
        searchesByDay,
        searchTypeBreakdown,
      };
    },
    enabled: false, // Only fetch when explicitly called
  });

  return {
    trackSearch: trackSearch.mutate,
    insights,
    isLoadingInsights,
    fetchInsights: refetchInsights,
  };
};
