import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AISearchResult {
  id: string;
  company_name: string;
  industry: string | null;
  lead_score: number | null;
  lead_classification: string | null;
  city: string | null;
  employee_size_label: string | null;
  hot_reason: string | null;
  match_explanation?: string;
}

export interface ParsedFilters {
  search?: string;
  industry?: string;
  city?: string;
  employeeSizeMin?: number;
  employeeSizeMax?: number;
  signalCategory?: string;
  leadClassification?: string;
  companyType?: string;
  hasSecurityConcern?: boolean;
}

export const useAISearch = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchResults, setSearchResults] = useState<AISearchResult[]>([]);
  const [parsedFilters, setParsedFilters] = useState<ParsedFilters>({});
  const [aiExplanation, setAiExplanation] = useState<string>('');

  // Parse natural language query into filters
  const parseQuery = useCallback(async (query: string): Promise<ParsedFilters> => {
    const { data, error } = await supabase.rpc('parse_ai_search_query', { p_query: query });
    
    if (error) {
      console.error('Error parsing query:', error);
      return {};
    }
    
    return data as ParsedFilters;
  }, []);

  // Execute AI-powered search
  const searchMutation = useMutation({
    mutationFn: async (naturalQuery: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Parse the natural language query
      const filters = await parseQuery(naturalQuery);
      setParsedFilters(filters);

      // Build the query
      let query = supabase
        .from('ai_prospects')
        .select(`
          id, company_name, industry, lead_score, lead_classification,
          city, employee_size_label, hot_reason, intent_level,
          primary_contact_name, primary_contact_email
        `)
        .eq('is_duplicate', false)
        .neq('status', 'disqualified');

      // Apply parsed filters
      if (filters.industry) {
        query = query.ilike('industry', `%${filters.industry}%`);
      }
      if (filters.city) {
        query = query.ilike('city', `%${filters.city}%`);
      }
      if (filters.employeeSizeMin) {
        query = query.gte('employee_size_min', filters.employeeSizeMin);
      }
      if (filters.employeeSizeMax) {
        query = query.lte('employee_size_max', filters.employeeSizeMax);
      }
      if (filters.leadClassification) {
        query = query.eq('lead_classification', filters.leadClassification as 'cold' | 'warm' | 'hot');
      }
      if (filters.companyType) {
        query = query.eq('company_type', filters.companyType);
      }
      if (filters.hasSecurityConcern) {
        query = query.eq('has_security_concern', true);
      }

      // Order by lead score
      query = query.order('lead_score', { ascending: false }).limit(50);

      const { data, error } = await query;
      if (error) throw error;

      // Generate explanation
      const filterDescriptions: string[] = [];
      if (filters.industry) filterDescriptions.push(`industry matching "${filters.industry}"`);
      if (filters.city) filterDescriptions.push(`located in ${filters.city}`);
      if (filters.employeeSizeMin || filters.employeeSizeMax) {
        filterDescriptions.push(`${filters.employeeSizeMin || 0}-${filters.employeeSizeMax || '∞'} employees`);
      }
      if (filters.leadClassification) filterDescriptions.push(`${filters.leadClassification} leads`);
      if (filters.signalCategory) filterDescriptions.push(`with ${filters.signalCategory.replace('_', ' ')} signals`);
      if (filters.hasSecurityConcern) filterDescriptions.push(`showing security concerns`);

      const explanation = filterDescriptions.length > 0
        ? `Found ${data?.length || 0} prospects matching: ${filterDescriptions.join(', ')}`
        : `Showing top ${data?.length || 0} prospects by score`;

      setAiExplanation(explanation);

      // Save search history - cast to any to bypass strict Json typing
      await (supabase.from('ai_prospect_search_history') as any).insert([{
        user_id: user.id,
        natural_query: naturalQuery,
        parsed_filters: filters,
        result_count: data?.length || 0,
        ai_explanation: explanation,
      }]);

      return data || [];
    },
    onSuccess: (data) => {
      setSearchResults(data);
      toast({ title: `Found ${data.length} matching prospects` });
    },
    onError: (error: Error) => {
      toast({ title: 'Search failed', description: error.message, variant: 'destructive' });
    },
  });

  // Get search suggestions
  const getSuggestions = useCallback(() => {
    return [
      'Companies hiring DevOps engineers in Bangalore',
      'Funded startups that may need cloud support',
      '25-150 employee companies with IT expansion',
      'HOT leads in manufacturing sector',
      'Security-concerned enterprises in Mumbai',
      'Startups using AWS or Azure',
    ];
  }, []);

  return {
    searchResults,
    parsedFilters,
    aiExplanation,
    search: searchMutation.mutate,
    searchAsync: searchMutation.mutateAsync,
    isSearching: searchMutation.isPending,
    getSuggestions,
    clearResults: () => {
      setSearchResults([]);
      setParsedFilters({});
      setAiExplanation('');
    },
  };
};
