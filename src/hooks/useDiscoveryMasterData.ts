import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Country {
  id: string;
  country_name: string;
  iso_code_2: string;
  iso_code_3: string;
  region: string | null;
  flag_emoji: string | null;
}

export interface City {
  id: string;
  city_name: string;
  country_id: string;
  state: string | null;
  is_major: boolean;
}

export interface Industry {
  id: string;
  industry_name: string;
  industry_code: string;
  category: string;
  parent_industry: string | null;
  ai_weight: number;
}

export interface EmployeeRange {
  id: string;
  range_label: string;
  min_value: number;
  max_value: number | null;
  segment_type: string;
}

export interface SignalType {
  id: string;
  signal_key: string;
  signal_name: string;
  signal_description: string | null;
  ai_category: string;
  weight: number;
  icon: string | null;
  color: string | null;
}

export interface DiscoveryCriteria {
  id?: string;
  tenant_id: string;
  country_ids: string[];
  city_ids: string[];
  industry_ids: string[];
  employee_range_id: string | null;
  signal_type_ids: string[];
  daily_cap: number;
  frequency_hours: number;
  is_auto_enabled: boolean;
  last_run_at?: string | null;
  next_run_at?: string | null;
  total_discovered_today?: number;
  last_error?: string | null;
}

export const PLAN_LIMITS = {
  starter:    { countries: 1, cities: 3,  industries: 3,  signals: 2  },
  growth:     { countries: 3, cities: 10, industries: 10, signals: 999 },
  enterprise: { countries: 999, cities: 999, industries: 999, signals: 999 },
  trial:      { countries: 1, cities: 3,  industries: 3,  signals: 2  },
};

export const useDiscoveryMasterData = () => {
  const { data: countries = [], isLoading: countriesLoading } = useQuery({
    queryKey: ['countries-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('countries_master')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (error) throw error;
      return data as Country[];
    },
    staleTime: Infinity,
  });

  const { data: cities = [], isLoading: citiesLoading } = useQuery({
    queryKey: ['cities-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cities_master')
        .select('*')
        .order('display_order');
      if (error) throw error;
      return data as City[];
    },
    staleTime: Infinity,
  });

  const { data: industries = [], isLoading: industriesLoading } = useQuery({
    queryKey: ['industries-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('industries_master')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (error) throw error;
      return data as Industry[];
    },
    staleTime: Infinity,
  });

  const { data: employeeRanges = [], isLoading: rangesLoading } = useQuery({
    queryKey: ['employee-ranges-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employee_ranges_master')
        .select('*')
        .order('display_order');
      if (error) throw error;
      return data as EmployeeRange[];
    },
    staleTime: Infinity,
  });

  const { data: signalTypes = [], isLoading: signalsLoading } = useQuery({
    queryKey: ['signal-types-master'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('signal_types_master')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (error) throw error;
      return data as SignalType[];
    },
    staleTime: Infinity,
  });

  const isLoading = countriesLoading || citiesLoading || industriesLoading || rangesLoading || signalsLoading;

  return { countries, cities, industries, employeeRanges, signalTypes, isLoading };
};

export const useDiscoveryCriteria = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['my-profile-tenant', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).maybeSingle();
      return data;
    },
    enabled: !!user,
  });
  const tenantId = profile?.tenant_id;

  const { data: criteria, isLoading } = useQuery({
    queryKey: ['discovery-criteria', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('discovery_criteria')
        .select('*')
        .eq('tenant_id', tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as DiscoveryCriteria | null;
    },
    enabled: !!tenantId,
  });

  const saveCriteria = useMutation({
    mutationFn: async (data: Partial<DiscoveryCriteria>) => {
      if (!tenantId) throw new Error('No tenant');
      const payload = { ...data, tenant_id: tenantId };
      if (criteria?.id) {
        const { error } = await supabase
          .from('discovery_criteria')
          .update(payload)
          .eq('tenant_id', tenantId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('discovery_criteria')
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery-criteria', tenantId] });
      toast({ title: '✅ Discovery criteria saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  return { criteria, isLoading, saveCriteria, tenantId };
};
