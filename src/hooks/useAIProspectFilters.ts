import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SavedFilter {
  id: string;
  filter_name: string;
  description: string | null;
  filter_config: FilterConfig;
  is_shared: boolean;
  is_default: boolean;
  usage_count: number;
  created_by: string | null;
  created_at: string;
}

export interface FilterConfig {
  search?: string;
  industry?: string;
  country?: string;
  city?: string;
  leadClassification?: 'cold' | 'warm' | 'hot';
  intentLevel?: 'low' | 'medium' | 'high';
  status?: string;
  minScore?: number;
  maxScore?: number;
  assignedTo?: string;
  // IT-specific filters
  employeeSizeMin?: number;
  employeeSizeMax?: number;
  techStack?: string[];
  detectedCloudPlatform?: string;
  hasSecurityConcern?: boolean;
  callImmediately?: boolean;
  activityWithinDays?: number;
  signalCategory?: string;
  companyType?: string;
  isOutsourcingFriendly?: boolean;
}

export const useAIProspectFilters = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentFilters, setCurrentFilters] = useState<FilterConfig>({});

  // Fetch saved filters
  const { data: savedFilters, isLoading: isLoadingFilters } = useQuery({
    queryKey: ['ai-prospect-saved-filters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_prospect_saved_filters')
        .select('*')
        .order('usage_count', { ascending: false });
      
      if (error) throw error;
      return data as SavedFilter[];
    },
  });

  // Save new filter
  const saveFilter = useMutation({
    mutationFn: async ({ 
      name, 
      description, 
      config, 
      isShared 
    }: { 
      name: string; 
      description?: string; 
      config: FilterConfig; 
      isShared?: boolean 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const insertData: {
        filter_name: string;
        description: string | null;
        filter_config: Record<string, unknown>;
        is_shared: boolean;
        created_by: string;
      } = {
        filter_name: name,
        description: description || null,
        filter_config: config as Record<string, unknown>,
        is_shared: isShared || false,
        created_by: user.id,
      };

      // Using any to bypass strict type checking since table was just created
      const { data, error } = await (supabase
        .from('ai_prospect_saved_filters') as any)
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-saved-filters'] });
      toast({ title: 'Filter saved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to save filter', description: error.message, variant: 'destructive' });
    },
  });

  // Delete filter
  const deleteFilter = useMutation({
    mutationFn: async (filterId: string) => {
      const { error } = await supabase
        .from('ai_prospect_saved_filters')
        .delete()
        .eq('id', filterId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-saved-filters'] });
      toast({ title: 'Filter deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete filter', description: error.message, variant: 'destructive' });
    },
  });

  // Apply a saved filter
  const applyFilter = useCallback(async (filter: SavedFilter) => {
    setCurrentFilters(filter.filter_config);
    
    // Update usage count
    await supabase
      .from('ai_prospect_saved_filters')
      .update({ 
        usage_count: filter.usage_count + 1,
        last_used_at: new Date().toISOString(),
      })
      .eq('id', filter.id);
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setCurrentFilters({});
  }, []);

  // Update a single filter value
  const updateFilter = useCallback(<K extends keyof FilterConfig>(
    key: K, 
    value: FilterConfig[K]
  ) => {
    setCurrentFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  // Preset filter configurations for common use cases
  const presetFilters = {
    hotLeadsOnly: {
      name: 'Hot Leads Only',
      config: { leadClassification: 'hot' as const, callImmediately: true },
    },
    cloudDevOpsNeeds: {
      name: 'Cloud/DevOps Needs',
      config: { signalCategory: 'job_posting', detectedCloudPlatform: 'AWS' },
    },
    smeTarget: {
      name: 'SME Target (25-150)',
      config: { employeeSizeMin: 25, employeeSizeMax: 150 },
    },
    activeRecently: {
      name: 'Active in 7 Days',
      config: { activityWithinDays: 7 },
    },
    securityConcerns: {
      name: 'Security Opportunities',
      config: { hasSecurityConcern: true },
    },
  };

  return {
    currentFilters,
    setCurrentFilters,
    savedFilters,
    isLoadingFilters,
    saveFilter: saveFilter.mutate,
    isSaving: saveFilter.isPending,
    deleteFilter: deleteFilter.mutate,
    applyFilter,
    clearFilters,
    updateFilter,
    presetFilters,
  };
};
