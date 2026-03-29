import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';

// AIProspect is a unified view over the `prospects` table
// Fields are mapped so AI Prospects page works with the same data as Prospect List
export interface AIProspect {
  // Core (mapped from prospects)
  id: string;
  // Extra fields used by detail panel / convert dialog (nullable, may not exist in prospects table)
  ai_growth_focus_areas: string[] | null;
  ai_recommended_services: unknown[] | null;
  last_enriched_at: string | null;
  enrichment_status: string | null;
  company_type: string | null;
  ai_it_needs_summary: string | null;
  tenant_id: string | null;
  domain: string | null;
  company_name: string;           // = business_name
  industry: string | null;        // from industry.name (joined)
  city: string | null;
  country: string | null;
  website: string | null;
  primary_contact_name: string | null;   // = contact_person
  primary_contact_title: string | null;
  primary_contact_email: string | null;  // = email
  primary_contact_phone: string | null;  // = mobile
  primary_contact_linkedin: string | null;
  lead_score: number | null;
  intent_level: string | null;
  lead_classification: string | null;
  status: string | null;
  ai_research_summary: string | null;
  source_details: string | null;
  source: string | null;
  assigned_to: string | null;
  assigned_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  created_by: string | null;
  deleted_at: string | null;
  // AI enrichment fields (nullable, populated by enrichment engine)
  ai_likely_service_needs: string[] | null;
  ai_sales_talking_points: string[] | null;
  ai_personalized_opener: string | null;
  ai_email_template: string | null;
  ai_whatsapp_template: string | null;
  ai_business_challenges: string[] | null;
  detected_cms: string | null;
  detected_cloud_platform: string | null;
  has_security_concern: boolean | null;
  tech_stack: string[] | null;
  employee_size_label: string | null;
  revenue_range_label: string | null;
  hot_reason: string | null;
  profiles?: { full_name: string; email: string } | null;
  // Raw prospect fields for compatibility
  _raw?: Record<string, unknown>;
}

export interface AIProspectFilters {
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
}

// Map a raw `prospects` row + optional `ai_prospects` row to AIProspect shape
function mapProspectToAI(
  row: Record<string, unknown>,
  aiProfile?: Record<string, unknown>
): AIProspect {
  const aiScore = (aiProfile?.lead_score as number | null) ?? (row.ai_score as number | null) ?? 0;
  const aiIntent = (aiProfile?.intent_level as string | null) ?? (row.intent_signal as string | null) ?? 'low';

  // Derive classification from score when AI profile doesn't provide it
  let lead_classification = (aiProfile?.lead_classification as string | null) ?? null;
  if (!lead_classification) {
    if (aiScore >= 70) lead_classification = 'hot';
    else if (aiScore >= 40) lead_classification = 'warm';
    else lead_classification = 'cold';
  }

  // Map prospect status to AI status for fallback
  const statusMap: Record<string, string> = {
    not_called: 'new',
    call_attempted: 'contacted',
    connected: 'contacted',
    interested: 'qualified',
    converted_to_lead: 'converted',
    not_interested: 'disqualified',
    do_not_call: 'disqualified',
  };

  const industryObj = row.industry as { name: string } | undefined;
  const rawTechStack = aiProfile?.tech_stack;
  const rawServiceNeeds = aiProfile?.ai_likely_service_needs;
  const rawChallenges = aiProfile?.ai_business_challenges;
  const rawGrowthAreas = aiProfile?.ai_growth_focus_areas;
  const rawTalkingPoints = aiProfile?.ai_sales_talking_points;
  const rawRecommendedServices = aiProfile?.ai_recommended_services;

  return {
    id: row.id as string,
    tenant_id: (aiProfile?.tenant_id as string | null) ?? (row.tenant_id as string | null),
    domain: (aiProfile?.domain as string | null) ?? null,
    company_name: (aiProfile?.company_name as string | null) ?? (row.business_name as string),
    industry: (aiProfile?.industry as string | null) ?? industryObj?.name ?? null,
    city: (aiProfile?.city as string | null) ?? (row.city as string | null),
    country: (aiProfile?.country as string | null) ?? null,
    website: (aiProfile?.website as string | null) ?? null,
    primary_contact_name: (aiProfile?.primary_contact_name as string | null) ?? (row.contact_person as string | null),
    primary_contact_title: (aiProfile?.primary_contact_title as string | null) ?? null,
    primary_contact_email: (aiProfile?.primary_contact_email as string | null) ?? (row.email as string | null),
    primary_contact_phone: (aiProfile?.primary_contact_phone as string | null) ?? (row.mobile as string | null),
    primary_contact_linkedin: (aiProfile?.primary_contact_linkedin as string | null) ?? null,
    lead_score: aiScore,
    intent_level: aiIntent,
    lead_classification,
    status: (aiProfile?.status as string | null) ?? (statusMap[row.status as string] ?? (row.status as string | null)),
    enrichment_status: (aiProfile?.enrichment_status as string | null) ?? null,
    ai_research_summary: (aiProfile?.ai_research_summary as string | null) ?? (row.notes as string | null),
    source_details: (aiProfile?.source_details as string | null) ?? (row.source_detail as string | null),
    source: (row.source as string | null) ?? null,
    assigned_to: (aiProfile?.assigned_to as string | null) ?? (row.assigned_sales_executive_id as string | null),
    assigned_at: (aiProfile?.assigned_at as string | null) ?? null,
    created_at: (aiProfile?.created_at as string | null) ?? (row.created_at as string | null),
    updated_at: (aiProfile?.updated_at as string | null) ?? (row.updated_at as string | null),
    created_by: (aiProfile?.created_by as string | null) ?? (row.created_by_user_id as string | null),
    deleted_at: (aiProfile?.deleted_at as string | null) ?? (row.deleted_at as string | null),
    ai_likely_service_needs: Array.isArray(rawServiceNeeds) ? (rawServiceNeeds as string[]) : null,
    ai_sales_talking_points: Array.isArray(rawTalkingPoints) ? (rawTalkingPoints as string[]) : null,
    ai_personalized_opener: (aiProfile?.ai_personalized_opener as string | null) ?? null,
    ai_email_template: (aiProfile?.ai_email_template as string | null) ?? null,
    ai_whatsapp_template: (aiProfile?.ai_whatsapp_template as string | null) ?? null,
    ai_business_challenges: Array.isArray(rawChallenges) ? (rawChallenges as string[]) : null,
    ai_growth_focus_areas: Array.isArray(rawGrowthAreas) ? (rawGrowthAreas as string[]) : null,
    ai_recommended_services: Array.isArray(rawRecommendedServices) ? (rawRecommendedServices as unknown[]) : null,
    ai_it_needs_summary: (aiProfile?.ai_it_needs_summary as string | null) ?? null,
    last_enriched_at: (aiProfile?.last_enriched_at as string | null) ?? null,
    company_type: (aiProfile?.company_type as string | null) ?? null,
    detected_cms: (aiProfile?.detected_cms as string | null) ?? null,
    detected_cloud_platform: (aiProfile?.detected_cloud_platform as string | null) ?? null,
    has_security_concern: (aiProfile?.has_security_concern as boolean | null) ?? null,
    tech_stack: Array.isArray(rawTechStack) ? (rawTechStack as string[]) : null,
    employee_size_label: (aiProfile?.employee_size_label as string | null) ?? null,
    revenue_range_label: (aiProfile?.revenue_range_label as string | null) ?? null,
    hot_reason: (aiProfile?.hot_reason as string | null) ?? null,
    profiles: null,
    _raw: row,
  };
}

export const useAIProspects = (filters?: AIProspectFilters) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEnriching, setIsEnriching] = useState(false);
  const { tenantId } = useTenantFilter();

  // Fetch prospects from unified `prospects` table
  const { data: prospects, isLoading, refetch } = useQuery({
    queryKey: ['ai-prospects', filters, tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from('prospects')
        .select('*, industry:industries(name)')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null)
        .order('ai_score', { ascending: false, nullsFirst: false });

      if (filters?.search) {
        query = query.or(
          `business_name.ilike.%${filters.search}%,contact_person.ilike.%${filters.search}%,email.ilike.%${filters.search}%`
        );
      }
      if (filters?.city) {
        query = query.ilike('city', `%${filters.city}%`);
      }
      if (filters?.intentLevel) {
        query = query.eq('intent_signal', filters.intentLevel);
      }
      if (filters?.status) {
        // Map AI status back to prospect status for filtering
        const reverseMap: Record<string, string> = {
          new: 'not_called',
          contacted: 'call_attempted',
          qualified: 'interested',
          converted: 'converted_to_lead',
        };
        const mappedStatus = reverseMap[filters.status] || filters.status;
        query = query.eq('status', mappedStatus as any);
      }
      if (filters?.minScore !== undefined) {
        query = query.gte('ai_score', filters.minScore);
      }
      if (filters?.maxScore !== undefined) {
        query = query.lte('ai_score', filters.maxScore);
      }
      if (filters?.assignedTo) {
        query = query.eq('assigned_sales_executive_id', filters.assignedTo);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = (data as Record<string, unknown>[]) || [];
      const prospectIds = rows.map((r) => r.id as string).filter(Boolean);

      const aiProfilesById = new Map<string, Record<string, unknown>>();
      if (prospectIds.length > 0) {
        const { data: aiProfiles, error: aiError } = await supabase
          .from('ai_prospects')
          .select('*')
          .in('id', prospectIds);

        if (!aiError && aiProfiles) {
          for (const profile of aiProfiles) {
            aiProfilesById.set(profile.id, profile as unknown as Record<string, unknown>);
          }
        }
      }

      const mapped = rows.map((row) => {
        const id = row.id as string;
        return mapProspectToAI(row, aiProfilesById.get(id));
      });

      // Apply client-side classification filter
      if (filters?.leadClassification) {
        return mapped.filter(p => p.lead_classification === filters.leadClassification);
      }

      return mapped;
    },
  });

  // Create prospect in the unified `prospects` table
  const createProspect = useMutation({
    mutationFn: async (data: {
      company_name: string;
      website?: string | null;
      industry?: string | null;
      country?: string | null;
      city?: string | null;
      primary_contact_name?: string | null;
      primary_contact_title?: string | null;
      primary_contact_email?: string | null;
      primary_contact_phone?: string | null;
      data_source?: string;
      source_details?: string;
    }) => {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      
      // Get tenant_id from user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userId)
        .single();

      const { data: result, error } = await supabase
        .from('prospects')
        .insert({
          business_name: data.company_name,
          contact_person: data.primary_contact_name || null,
          mobile: data.primary_contact_phone || 'N/A',
          email: data.primary_contact_email || null,
          city: data.city || null,
          source: 'manual' as any,
          source_detail: data.source_details || null,
          notes: null,
          status: 'not_called' as any,
          call_list_id: null,
          created_by_user_id: userId || null,
          tenant_id: profile?.tenant_id,
        } as any)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({ title: 'Prospect created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Bulk import
  const importProspects = useMutation({
    mutationFn: async (prospectsData: Array<{
      company_name: string;
      primary_contact_name?: string | null;
      primary_contact_email?: string | null;
      primary_contact_phone?: string | null;
      city?: string | null;
      industry?: string | null;
      source_details?: string | null;
    }>) => {
      const { data: authData } = await supabase.auth.getUser();
      const rows = prospectsData.map(p => ({
        business_name: p.company_name,
        contact_person: p.primary_contact_name || null,
        mobile: p.primary_contact_phone || 'N/A',
        email: p.primary_contact_email || null,
        city: p.city || null,
        source: 'manual' as const,
        source_detail: p.source_details || null,
        status: 'not_called' as const,
        call_list_id: null,
        created_by_user_id: authData.user?.id || null,
      }));
      const { data, error } = await supabase
        .from('prospects')
        .insert(rows as any)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({ title: `${data.length} prospects imported successfully` });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to import prospects', description: error.message, variant: 'destructive' });
    },
  });

  // Update prospect
  const updateProspect = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<AIProspect>) => {
      const { data, error } = await supabase
        .from('prospects')
        .update({
          business_name: updates.company_name,
          contact_person: updates.primary_contact_name,
          email: updates.primary_contact_email,
          mobile: updates.primary_contact_phone || undefined,
          city: updates.city,
          notes: updates.ai_research_summary,
          ai_score: updates.lead_score,
          intent_signal: updates.intent_level,
        } as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({ title: 'Prospect updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Delete (soft delete)
  const deleteProspect = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('prospects')
        .update({ deleted_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({ title: 'Prospect deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Enrich via edge function (uses prospect IDs from prospects table)
  const enrichProspects = async (
    prospectIds: string[],
    enrichmentType: 'company_research' | 'intent_detection' | 'full_enrichment' = 'full_enrichment'
  ) => {
    setIsEnriching(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-prospect-enrichment', {
        body: { prospectIds, enrichmentType },
      });
      if (error) throw error;
      if (data?.success) {
        toast({
          title: 'AI Enrichment Complete',
          description: `${data.successful}/${data.processed} prospects enriched successfully`,
        });
        queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
        queryClient.invalidateQueries({ queryKey: ['prospects'] });
        queryClient.invalidateQueries({ queryKey: ['unified-intent'] });
      } else {
        throw new Error(data?.error || 'Enrichment failed');
      }
      return data;
    } catch (error) {
      toast({
        title: 'Enrichment Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsEnriching(false);
    }
  };

  // Assign prospect
  const assignProspect = useMutation({
    mutationFn: async ({ prospectId, userId }: { prospectId: string; userId: string | null }) => {
      const { data, error } = await supabase
        .from('prospects')
        .update({ assigned_sales_executive_id: userId } as any)
        .eq('id', prospectId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      toast({ title: 'Prospect assigned' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Convert to lead using the existing RPC (works on prospects table)
  const convertToLead = useMutation({
    mutationFn: async (params: {
      prospectId: string;
      formData?: {
        business_name?: string;
        contact_person?: string;
        mobile?: string;
        email?: string;
        city?: string;
        industry_id?: string;
        lead_source?: string;
        remarks?: string;
        lead_score?: number;
        interested_services?: string[];
        expected_amount?: number;
      };
      forceConvert?: boolean;
    }) => {
      const prospect = prospects?.find(p => p.id === params.prospectId);
      if (!prospect) throw new Error('Prospect not found');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('convert_prospect_to_lead', {
        p_prospect_id: params.prospectId,
        p_user_id: user.id,
      });

      if (error) throw error;
      return { leadId: data, prospectId: params.prospectId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Prospect converted to Lead' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to convert prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Stats derived from unified prospects table
  const { data: stats } = useQuery({
    queryKey: ['ai-prospects-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospects')
        .select('ai_score, intent_signal, status')
        .is('deleted_at', null);

      if (error) throw error;

      const total = data.length;
      const hot = data.filter(p => (p.ai_score ?? 0) >= 70).length;
      const warm = data.filter(p => (p.ai_score ?? 0) >= 40 && (p.ai_score ?? 0) < 70).length;
      const cold = data.filter(p => p.ai_score !== null && (p.ai_score ?? 0) < 40).length;
      const highIntent = data.filter(p => p.intent_signal === 'high').length;
      const enriched = data.filter(p => p.ai_score !== null).length;
      const converted = data.filter(p => p.status === 'converted_to_lead').length;

      return { total, hot, warm, cold, highIntent, enriched, converted };
    },
  });

  return {
    prospects,
    isLoading,
    stats,
    isEnriching,
    isConverting: convertToLead.isPending,
    refetch,
    createProspect: createProspect.mutate,
    importProspects: importProspects.mutate,
    updateProspect: updateProspect.mutate,
    deleteProspect: deleteProspect.mutate,
    enrichProspects,
    assignProspect: assignProspect.mutate,
    convertToLead: convertToLead.mutate,
    convertToLeadAsync: convertToLead.mutateAsync,
  };
};
