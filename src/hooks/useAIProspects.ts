import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// AIProspect is a unified view over the `prospects` table
// Fields are mapped so AI Prospects page works with the same data as Prospect List
export interface AIProspect {
  // Core (mapped from prospects)
  id: string;
  // Extra fields used by detail panel / convert dialog (nullable, may not exist in prospects table)
  ai_growth_focus_areas: string[] | null;
  ai_recommended_services: unknown[] | null;
  last_enriched_at: string | null;
  company_type: string | null;
  ai_it_needs_summary: string | null;
  tenant_id: string | null;
  company_name: string;           // = business_name
  industry: string | null;        // from industry.name (joined)
  city: string | null;
  country: string | null;
  website: string | null;
  primary_contact_name: string | null;   // = contact_person
  primary_contact_title: string | null;  // not in prospects, null
  primary_contact_email: string | null;  // = email
  primary_contact_phone: string | null;  // = mobile
  primary_contact_linkedin: string | null;
  lead_score: number | null;             // = ai_score
  intent_level: string | null;           // = intent_signal
  lead_classification: string | null;    // derived from ai_score
  status: string | null;                 // = status (mapped)
  ai_research_summary: string | null;    // = notes
  source_details: string | null;         // = source_detail
  source: string | null;                 // = source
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

// Map a raw `prospects` row to AIProspect shape
function mapProspectToAI(row: Record<string, unknown>): AIProspect {
  const aiScore = (row.ai_score as number | null) ?? null;
  
  // Derive classification from score
  let lead_classification: string | null = null;
  if (aiScore !== null) {
    if (aiScore >= 70) lead_classification = 'hot';
    else if (aiScore >= 40) lead_classification = 'warm';
    else lead_classification = 'cold';
  }

  // Map prospect status to AI status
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

  return {
    id: row.id as string,
    tenant_id: row.tenant_id as string | null,
    company_name: row.business_name as string,
    industry: industryObj?.name ?? null,
    city: row.city as string | null,
    country: null,
    website: null,
    primary_contact_name: row.contact_person as string | null,
    primary_contact_title: null,
    primary_contact_email: row.email as string | null,
    primary_contact_phone: row.mobile as string | null,
    primary_contact_linkedin: null,
    lead_score: aiScore,
    intent_level: row.intent_signal as string | null,
    lead_classification,
    status: statusMap[(row.status as string)] ?? (row.status as string | null),
    ai_research_summary: row.notes as string | null,
    source_details: row.source_detail as string | null,
    source: row.source as string | null,
    assigned_to: row.assigned_sales_executive_id as string | null,
    assigned_at: null,
    created_at: row.created_at as string | null,
    updated_at: row.updated_at as string | null,
    created_by: row.created_by_user_id as string | null,
    deleted_at: row.deleted_at as string | null,
    ai_likely_service_needs: null,
    ai_sales_talking_points: null,
    ai_personalized_opener: null,
    ai_email_template: null,
    ai_whatsapp_template: null,
    ai_business_challenges: null,
    ai_growth_focus_areas: null,
    ai_recommended_services: null,
    ai_it_needs_summary: null,
    last_enriched_at: null,
    company_type: null,
    detected_cms: null,
    detected_cloud_platform: null,
    has_security_concern: null,
    tech_stack: null,
    employee_size_label: null,
    revenue_range_label: null,
    hot_reason: null,
    profiles: null,
    _raw: row,
  };
}

export const useAIProspects = (filters?: AIProspectFilters) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEnriching, setIsEnriching] = useState(false);

  // Fetch prospects from unified `prospects` table
  const { data: prospects, isLoading, refetch } = useQuery({
    queryKey: ['ai-prospects', filters],
    queryFn: async () => {
      let query = supabase
        .from('prospects')
        .select('*, industry:industries(name)')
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

      const mapped = (data as Record<string, unknown>[]).map(mapProspectToAI);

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
          created_by_user_id: authData.user?.id || null,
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
        client_category?: string;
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
