import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface SmartFilterCriteria {
  intent_threshold?: number;
  last_activity_days?: number;
  status_include?: string[];
  stage_duration_days?: number;
  no_activity_days?: number;
  classification?: string;
  no_contact?: boolean;
  amount_threshold?: number;
  followup_overdue?: boolean;
  days_overdue?: number;
  confidence?: 'low' | 'medium' | 'high';
}

export interface SmartFilter {
  id: string;
  filter_name: string;
  filter_key: string;
  description: string | null;
  module: string;
  ai_criteria: SmartFilterCriteria;
  is_enabled: boolean;
  allowed_roles: string[];
  display_order: number;
}

export interface SmartFilterResult {
  filterId: string;
  filterName: string;
  description: string;
  confidence: 'low' | 'medium' | 'high';
  matchCount: number;
  matchReasons: string[];
  records: Array<{
    id: string;
    name: string;
    reason: string;
    score?: number;
  }>;
}

export const useAISmartFilters = (module: 'leads' | 'deals' | 'prospects') => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available smart filters for module
  const { data: smartFilters, isLoading: isLoadingFilters } = useQuery({
    queryKey: ['ai-smart-filters', module],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_smart_filters')
        .select('*')
        .eq('module', module)
        .eq('is_enabled', true)
        .order('display_order');

      if (error) throw error;
      return data as SmartFilter[];
    },
  });

  // Apply a smart filter and get results
  const applySmartFilter = useMutation({
    mutationFn: async (filterId: string): Promise<SmartFilterResult> => {
      const filter = smartFilters?.find(f => f.id === filterId);
      if (!filter) throw new Error('Filter not found');

      const criteria = filter.ai_criteria;
      let query;
      let matchReasons: string[] = [];

      // Build query based on module and criteria
      if (module === 'leads') {
        query = supabase
          .from('leads')
          .select('id, business_name, call_status, next_follow_up_date, expected_amount, created_at')
          .eq('is_archived', false)
          .eq('is_converted', false);

        if (criteria.status_include) {
          query = query.in('call_status', criteria.status_include);
          matchReasons.push(`Status: ${criteria.status_include.join(', ')}`);
        }

        if (criteria.followup_overdue) {
          const overdueDate = new Date();
          overdueDate.setDate(overdueDate.getDate() - (criteria.days_overdue || 0));
          query = query.lt('next_follow_up_date', overdueDate.toISOString());
          matchReasons.push(`Follow-up overdue by ${criteria.days_overdue}+ days`);
        }

        if (criteria.last_activity_days) {
          const activityDate = new Date();
          activityDate.setDate(activityDate.getDate() - criteria.last_activity_days);
          query = query.gte('updated_at', activityDate.toISOString());
          matchReasons.push(`Active in last ${criteria.last_activity_days} days`);
        }
      } else if (module === 'deals') {
        query = supabase
          .from('closures')
          .select('id, business_name, amount, payment_status, created_at, updated_at')
          .eq('is_archived', false);

        if (criteria.amount_threshold) {
          query = query.gte('amount', criteria.amount_threshold);
          matchReasons.push(`Amount ≥ ₹${criteria.amount_threshold.toLocaleString()}`);
        }

        if (criteria.stage_duration_days) {
          const staleDate = new Date();
          staleDate.setDate(staleDate.getDate() - criteria.stage_duration_days);
          query = query.lt('updated_at', staleDate.toISOString());
          matchReasons.push(`No update for ${criteria.stage_duration_days}+ days`);
        }
      } else if (module === 'prospects') {
        query = supabase
          .from('ai_prospects')
          .select('id, company_name, lead_classification, lead_score, last_contacted_at, created_at')
          .eq('is_duplicate', false)
          .neq('status', 'disqualified');

        if (criteria.classification) {
          query = query.eq('lead_classification', criteria.classification);
          matchReasons.push(`Classification: ${criteria.classification.toUpperCase()}`);
        }

        if (criteria.no_contact) {
          query = query.is('last_contacted_at', null);
          matchReasons.push('Never contacted');
        }

        if (criteria.intent_threshold) {
          query = query.gte('lead_score', criteria.intent_threshold);
          matchReasons.push(`Score ≥ ${criteria.intent_threshold}`);
        }
      }

      const { data, error } = await query!.limit(50);
      if (error) throw error;

      // Format results
      const records = (data || []).map((record: any) => ({
        id: record.id,
        name: record.business_name || record.company_name || 'Unknown',
        reason: matchReasons.join(' • '),
        score: record.lead_score || record.expected_amount || record.amount,
      }));

      return {
        filterId: filter.id,
        filterName: filter.filter_name,
        description: filter.description || '',
        confidence: criteria.confidence,
        matchCount: records.length,
        matchReasons,
        records,
      };
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to apply smart filter',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Track filter usage for analytics
  const trackFilterUsage = async (filterId: string, resultCount: number) => {
    if (!user?.id) return;

    await supabase.from('search_analytics').insert({
      user_id: user.id,
      search_query: `smart_filter:${filterId}`,
      search_module: module,
      result_count: resultCount,
      search_type: 'ai_smart',
    });
  };

  return {
    smartFilters,
    isLoadingFilters,
    applySmartFilter: applySmartFilter.mutateAsync,
    isApplying: applySmartFilter.isPending,
    trackFilterUsage,
  };
};
