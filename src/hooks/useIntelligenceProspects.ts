import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type IntentLevel = 'HOT' | 'WARM' | 'COLD';
export type ProspectSource = 'ai_discovery' | 'manual' | 'import' | 'partner' | 'api';
export type EnrichmentStatus = 'pending' | 'enriched' | 'failed' | 'skipped';
export type OutreachStatus = 'none' | 'emailed' | 'called' | 'linkedin' | 'replied' | 'meeting_set';

export interface IntentSignal {
  type: string;
  title: string;
  description: string;
  score_impact: number;
  detected_at: string;
}

export interface IntelligenceProspect {
  id: string;
  tenant_id: string;
  company_name: string;
  domain: string | null;
  website: string | null;
  industry: string | null;
  sub_industry: string | null;
  company_type: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  employee_range: string | null;
  employee_count_min: number | null;
  employee_count_max: number | null;
  revenue_range: string | null;
  revenue_min: number | null;
  revenue_max: number | null;
  founding_year: number | null;
  tech_stack: string[];
  detected_cms: string | null;
  detected_cloud: string | null;
  intent_score: number;
  intent_level: IntentLevel;
  intent_signals: IntentSignal[];
  last_signal_date: string | null;
  buying_probability: number;
  account_heat: number;
  ai_summary: string | null;
  ai_recommended_service: string | null;
  ai_cold_email: string | null;
  ai_linkedin_opener: string | null;
  ai_talking_points: string[];
  primary_contact_name: string | null;
  primary_contact_title: string | null;
  primary_contact_email: string | null;
  primary_contact_phone: string | null;
  primary_contact_linkedin: string | null;
  source: ProspectSource;
  enrichment_status: EnrichmentStatus;
  assigned_to: string | null;
  watchlisted_by: string[] | null;
  ignored_by: string[] | null;
  converted_lead_id: string | null;
  converted_at: string | null;
  outreach_status: OutreachStatus;
  tags: string[] | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface IntelligenceFilters {
  search?: string;
  industry?: string;
  country?: string;
  state?: string;
  city?: string;
  intent_level?: IntentLevel | 'all';
  source?: ProspectSource | 'all';
  outreach_status?: OutreachStatus | 'all';
  employee_range?: string;
  tech_stack?: string;
  assigned_to?: string;
  date_from?: string;
  date_to?: string;
}

export const useIntelligenceProspects = (filters: IntelligenceFilters = {}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: prospects = [], isLoading } = useQuery({
    queryKey: ['intelligence_prospects', filters],
    queryFn: async () => {
      let query = supabase
        .from('intelligence_prospects' as any)
        .select('*')
        .is('deleted_at', null)
        .order('intent_score', { ascending: false });

      if (filters.industry && filters.industry !== 'all') {
        query = query.ilike('industry', `%${filters.industry}%`);
      }
      if (filters.country && filters.country !== 'all') {
        query = query.ilike('country', `%${filters.country}%`);
      }
      if (filters.state && filters.state !== 'all') {
        query = query.ilike('state', `%${filters.state}%`);
      }
      if (filters.city && filters.city !== 'all') {
        query = query.ilike('city', `%${filters.city}%`);
      }
      if (filters.intent_level && filters.intent_level !== 'all') {
        query = query.eq('intent_level', filters.intent_level);
      }
      if (filters.source && filters.source !== 'all') {
        query = query.eq('source', filters.source);
      }
      if (filters.outreach_status && filters.outreach_status !== 'all') {
        query = query.eq('outreach_status', filters.outreach_status);
      }
      if (filters.assigned_to) {
        query = query.eq('assigned_to', filters.assigned_to);
      }
      if (filters.date_from) {
        query = query.gte('created_at', filters.date_from);
      }
      if (filters.date_to) {
        query = query.lte('created_at', filters.date_to + 'T23:59:59');
      }

      const { data, error } = await query.limit(200);
      if (error) throw error;

      let results = (data || []) as unknown as IntelligenceProspect[];

      // Client-side search
      if (filters.search) {
        const q = filters.search.toLowerCase().trim();
        results = results.filter(p =>
          (p.company_name?.toLowerCase() || '').includes(q) ||
          (p.domain?.toLowerCase() || '').includes(q) ||
          (p.city?.toLowerCase() || '').includes(q) ||
          (p.industry?.toLowerCase() || '').includes(q) ||
          (p.primary_contact_name?.toLowerCase() || '').includes(q) ||
          (p.primary_contact_phone || '').includes(q) ||
          (p.primary_contact_email?.toLowerCase() || '').includes(q)
        );
      }

      // Client-side tech stack filter
      if (filters.tech_stack) {
        const ts = filters.tech_stack.toLowerCase();
        results = results.filter(p =>
          (p.tech_stack || []).some(t => t.toLowerCase().includes(ts))
        );
      }

      return results;
    },
    staleTime: 30000,
  });

  // Stats
  const stats = {
    total: prospects.length,
    hot: prospects.filter(p => p.intent_level === 'HOT').length,
    warm: prospects.filter(p => p.intent_level === 'WARM').length,
    cold: prospects.filter(p => p.intent_level === 'COLD').length,
    converted: prospects.filter(p => p.converted_lead_id).length,
    avgScore: prospects.length
      ? Math.round(prospects.reduce((s, p) => s + p.intent_score, 0) / prospects.length)
      : 0,
  };

  // Update prospect
  const updateProspect = useMutation({
    mutationFn: async ({ id, ...data }: Partial<IntelligenceProspect> & { id: string }) => {
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .update(data as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
    },
    onError: (e: Error) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });

  // Assign to sales
  const assignToSales = useMutation({
    mutationFn: async ({ id, userId }: { id: string; userId: string }) => {
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .update({ assigned_to: userId, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      toast({ title: 'Prospect assigned' });
    },
    onError: (e: Error) => toast({ title: 'Assignment failed', description: e.message, variant: 'destructive' }),
  });

  // Watchlist toggle
  const toggleWatchlist = useMutation({
    mutationFn: async ({ id, prospect }: { id: string; prospect: IntelligenceProspect }) => {
      if (!user?.id) throw new Error('Not authenticated');
      const current = prospect.watchlisted_by || [];
      const isWatched = current.includes(user.id);
      const updated = isWatched ? current.filter(uid => uid !== user.id) : [...current, user.id];
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .update({ watchlisted_by: updated } as any)
        .eq('id', id);
      if (error) throw error;
      return !isWatched;
    },
    onSuccess: (added) => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      toast({ title: added ? 'Added to watchlist' : 'Removed from watchlist' });
    },
  });

  // Soft delete (ignore)
  const ignoreProspect = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .update({ deleted_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      toast({ title: 'Prospect removed from list' });
    },
  });

  // Hard delete
  const deleteProspect = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      toast({ title: 'Prospect permanently deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  // Update outreach status
  const updateOutreach = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OutreachStatus }) => {
      const { error } = await supabase
        .from('intelligence_prospects' as any)
        .update({ outreach_status: status, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      toast({ title: 'Outreach status updated' });
    },
  });

  return {
    prospects,
    isLoading,
    stats,
    updateProspect,
    assignToSales,
    toggleWatchlist,
    ignoreProspect,
    deleteProspect,
    updateOutreach,
    refetch: () => queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] }),
  };
};

export const useProspectSignals = (prospectId: string) => {
  const { data: signals = [], isLoading } = useQuery({
    queryKey: ['prospect_signals', prospectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_signals' as any)
        .select('*')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .order('detected_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!prospectId,
  });
  return { signals, isLoading };
};

export const useDiscoveryLogs = () => {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['prospect_intelligence_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_intelligence_logs' as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
  });
  return { logs, isLoading };
};
