import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface LinkedInSettings {
  id?: string;
  is_enabled: boolean;
  company_fetch_enabled: boolean;
  job_signal_enabled: boolean;
  decision_maker_fetch_enabled: boolean;
  job_change_detection: boolean;
  daily_request_limit: number;
  requests_per_minute: number;
  allowed_roles: string[];
  compliance_disclaimer: string;
}

export interface LinkedInJobSignal {
  id: string;
  prospect_id: string;
  job_title: string;
  job_category: string;
  job_url?: string;
  job_location?: string;
  intent_weight: number;
  is_active: boolean;
  detected_at: string;
}

export interface LinkedInDecisionMaker {
  id: string;
  prospect_id: string;
  full_name: string;
  title: string;
  role_category: string;
  linkedin_url?: string;
  company_name?: string;
  is_primary_contact: boolean;
  job_change_detected: boolean;
  previous_company?: string;
  previous_title?: string;
}

export interface LinkedInUsageStats {
  total_requests: number;
  company_fetches: number;
  job_signals_added: number;
  decision_makers_added: number;
  success_rate: number;
  rate_limit: {
    allowed: boolean;
    daily_used: number;
    daily_limit: number;
    minute_used: number;
    minute_limit: number;
  };
}

export const useLinkedInIntegration = (prospectId?: string) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch LinkedIn settings
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['linkedin-settings'],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.tenant_id) return null;

      const { data, error } = await supabase
        .from('linkedin_integration_settings')
        .select('*')
        .eq('tenant_id', profile.tenant_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      return data as LinkedInSettings | null;
    },
    enabled: !!user?.id,
  });

  // Fetch job signals for a prospect
  const { data: jobSignals, isLoading: jobsLoading } = useQuery({
    queryKey: ['linkedin-job-signals', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];

      const { data, error } = await supabase
        .from('linkedin_job_signals')
        .select('*')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .order('detected_at', { ascending: false });

      if (error) throw error;
      return data as LinkedInJobSignal[];
    },
    enabled: !!prospectId,
  });

  // Fetch decision makers for a prospect
  const { data: decisionMakers, isLoading: dmLoading } = useQuery({
    queryKey: ['linkedin-decision-makers', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];

      const { data, error } = await supabase
        .from('linkedin_decision_makers')
        .select('*')
        .eq('prospect_id', prospectId)
        .order('role_category', { ascending: true });

      if (error) throw error;
      return data as LinkedInDecisionMaker[];
    },
    enabled: !!prospectId,
  });

  // Fetch usage stats
  const { data: usageStats, refetch: refetchStats } = useQuery({
    queryKey: ['linkedin-usage-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: { action: 'get_usage_stats' },
      });

      if (error) throw error;
      return data.stats as LinkedInUsageStats;
    },
    enabled: !!user?.id,
  });

  // Save settings mutation
  const saveSettings = useMutation({
    mutationFn: async (newSettings: Partial<LinkedInSettings>) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const settingsData = {
        ...newSettings,
        tenant_id: profile.tenant_id,
        updated_at: new Date().toISOString(),
      };

      if (settings?.id) {
        const { error } = await supabase
          .from('linkedin_integration_settings')
          .update(settingsData)
          .eq('id', settings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('linkedin_integration_settings')
          .insert(settingsData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-settings'] });
      toast({ title: 'LinkedIn settings saved' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to save settings', description: error.message, variant: 'destructive' });
    },
  });

  // Enrich company from LinkedIn data
  const enrichCompany = useMutation({
    mutationFn: async ({ 
      linkedinUrl, 
      companyData, 
      targetProspectId 
    }: { 
      linkedinUrl?: string; 
      companyData?: Record<string, unknown>; 
      targetProspectId?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: {
          action: 'enrich_company',
          linkedinUrl,
          companyData,
          prospectId: targetProspectId || prospectId,
          source: 'manual',
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      refetchStats();
      toast({ 
        title: 'Company enriched', 
        description: `Data from ${data.source === 'cache' ? 'cache' : 'LinkedIn'}`
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Enrichment failed', description: error.message, variant: 'destructive' });
    },
  });

  // Add job signal
  const addJobSignal = useMutation({
    mutationFn: async ({ 
      title, 
      url, 
      location,
      targetProspectId,
    }: { 
      title: string; 
      url?: string; 
      location?: string;
      targetProspectId?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: {
          action: 'add_job_signal',
          prospectId: targetProspectId || prospectId,
          jobData: { title, url, location },
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-job-signals', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      refetchStats();
      toast({ 
        title: 'Job signal added', 
        description: `${data.category} - Intent weight: ${data.job_signal?.intent_weight}` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add job signal', description: error.message, variant: 'destructive' });
    },
  });

  // Add decision maker
  const addDecisionMaker = useMutation({
    mutationFn: async ({ 
      name, 
      title, 
      linkedinUrl, 
      company,
      targetProspectId,
    }: { 
      name: string; 
      title: string; 
      linkedinUrl?: string; 
      company?: string;
      targetProspectId?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: {
          action: 'add_decision_maker',
          prospectId: targetProspectId || prospectId,
          decisionMakerData: { name, title, linkedinUrl, company },
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-decision-makers', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      refetchStats();
      toast({ 
        title: 'Decision maker added', 
        description: data.is_primary ? 'Set as primary contact' : `Role: ${data.role_category}` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add decision maker', description: error.message, variant: 'destructive' });
    },
  });

  // Bulk add jobs
  const bulkAddJobs = useMutation({
    mutationFn: async ({ 
      jobs,
      targetProspectId,
    }: { 
      jobs: Array<{ title: string; url?: string; location?: string }>;
      targetProspectId?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: {
          action: 'bulk_add_jobs',
          prospectId: targetProspectId || prospectId,
          jobData: jobs,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-job-signals', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      refetchStats();
      toast({ 
        title: `${data.total_added} jobs added`, 
        description: `${data.it_relevant_jobs} IT-relevant signals detected` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add jobs', description: error.message, variant: 'destructive' });
    },
  });

  // Check for job changes
  const checkJobChange = useMutation({
    mutationFn: async ({ 
      linkedinUrl, 
      name, 
      title, 
      company 
    }: { 
      linkedinUrl: string; 
      name: string; 
      title: string; 
      company: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('linkedin-enrichment', {
        body: {
          action: 'check_job_change',
          decisionMakerData: { linkedinUrl, name, title, company },
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.job_changed) {
        queryClient.invalidateQueries({ queryKey: ['linkedin-decision-makers'] });
        queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
        toast({ 
          title: 'Job change detected!', 
          description: `Moved from ${data.previous.company} to ${data.current.company}` 
        });
      }
    },
  });

  return {
    // Settings
    settings,
    settingsLoading,
    saveSettings: saveSettings.mutate,
    isSaving: saveSettings.isPending,

    // Data
    jobSignals: jobSignals || [],
    decisionMakers: decisionMakers || [],
    usageStats,
    isLoading: jobsLoading || dmLoading,

    // Mutations
    enrichCompany: enrichCompany.mutate,
    enrichCompanyAsync: enrichCompany.mutateAsync,
    isEnriching: enrichCompany.isPending,

    addJobSignal: addJobSignal.mutate,
    isAddingJob: addJobSignal.isPending,

    addDecisionMaker: addDecisionMaker.mutate,
    isAddingDM: addDecisionMaker.isPending,

    bulkAddJobs: bulkAddJobs.mutate,
    isBulkAdding: bulkAddJobs.isPending,

    checkJobChange: checkJobChange.mutate,
    isCheckingChange: checkJobChange.isPending,

    // Helpers
    refetchStats,
  };
};
