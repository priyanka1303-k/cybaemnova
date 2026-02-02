import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

type AIProspectRow = Database['public']['Tables']['ai_prospects']['Row'];
type AIProspectInsert = Database['public']['Tables']['ai_prospects']['Insert'];

export interface AIProspect extends AIProspectRow {
  profiles?: { full_name: string; email: string } | null;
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

export const useAIProspects = (filters?: AIProspectFilters) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEnriching, setIsEnriching] = useState(false);

  // Fetch prospects with filters
  const { data: prospects, isLoading, refetch } = useQuery({
    queryKey: ['ai-prospects', filters],
    queryFn: async () => {
      let query = supabase
        .from('ai_prospects')
        .select('*')
        .order('lead_score', { ascending: false });

      if (filters?.search) {
        query = query.or(`company_name.ilike.%${filters.search}%,primary_contact_name.ilike.%${filters.search}%,primary_contact_email.ilike.%${filters.search}%`);
      }
      if (filters?.industry) {
        query = query.eq('industry', filters.industry);
      }
      if (filters?.country) {
        query = query.eq('country', filters.country);
      }
      if (filters?.city) {
        query = query.eq('city', filters.city);
      }
      if (filters?.leadClassification) {
        query = query.eq('lead_classification', filters.leadClassification);
      }
      if (filters?.intentLevel) {
        query = query.eq('intent_level', filters.intentLevel);
      }
      if (filters?.status) {
        query = query.eq('status', filters.status as AIProspectRow['status']);
      }
      if (filters?.minScore !== undefined) {
        query = query.gte('lead_score', filters.minScore);
      }
      if (filters?.maxScore !== undefined) {
        query = query.lte('lead_score', filters.maxScore);
      }
      if (filters?.assignedTo) {
        query = query.eq('assigned_to', filters.assignedTo);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as AIProspect[];
    },
  });

  // Create prospect
  const createProspect = useMutation({
    mutationFn: async (prospect: AIProspectInsert) => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .insert(prospect)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Prospect created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Bulk import prospects
  const importProspects = useMutation({
    mutationFn: async (prospectsData: AIProspectInsert[]) => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .insert(prospectsData)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: `${data.length} prospects imported successfully` });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to import prospects', description: error.message, variant: 'destructive' });
    },
  });

  // Update prospect
  const updateProspect = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<AIProspectRow>) => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Prospect updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Delete prospect
  const deleteProspect = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_prospects')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Prospect deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Enrich prospects using AI
  const enrichProspects = async (prospectIds: string[], enrichmentType: 'company_research' | 'intent_detection' | 'full_enrichment' = 'full_enrichment') => {
    setIsEnriching(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-prospect-enrichment', {
        body: { prospectIds, enrichmentType },
      });

      if (error) throw error;

      if (data.success) {
        toast({ 
          title: 'AI Enrichment Complete', 
          description: `${data.successful}/${data.processed} prospects enriched successfully` 
        });
        queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      } else {
        throw new Error(data.error || 'Enrichment failed');
      }

      return data;
    } catch (error) {
      toast({ 
        title: 'Enrichment Failed', 
        description: error instanceof Error ? error.message : 'Unknown error', 
        variant: 'destructive' 
      });
      throw error;
    } finally {
      setIsEnriching(false);
    }
  };

  // Assign prospect to user
  const assignProspect = useMutation({
    mutationFn: async ({ prospectId, userId }: { prospectId: string; userId: string | null }) => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .update({ 
          assigned_to: userId, 
          assigned_at: userId ? new Date().toISOString() : null 
        })
        .eq('id', prospectId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Prospect assigned' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign prospect', description: error.message, variant: 'destructive' });
    },
  });

  // Convert prospect to lead using the robust RPC function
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

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Use the RPC function for atomic conversion
      const { data, error } = await supabase.rpc('convert_ai_prospect_to_lead', {
        p_prospect_id: params.prospectId,
        p_user_id: user.id,
        p_business_name: params.formData?.business_name || prospect.company_name,
        p_contact_person: params.formData?.contact_person || prospect.primary_contact_name || 'Unknown',
        p_mobile: params.formData?.mobile || prospect.primary_contact_phone || '',
        p_email: params.formData?.email || prospect.primary_contact_email || null,
        p_city: params.formData?.city || prospect.city || 'Unknown',
        p_industry_id: params.formData?.industry_id || null,
        p_lead_source: params.formData?.lead_source || 'telecalling',
        p_client_category: params.formData?.client_category || 'local_service',
        p_remarks: params.formData?.remarks || prospect.ai_research_summary || null,
        p_lead_score: params.formData?.lead_score || prospect.lead_score || null,
        p_interested_services: params.formData?.interested_services || null,
        p_expected_amount: params.formData?.expected_amount || null,
        p_force_convert: params.forceConvert || false,
      });

      if (error) throw error;

      const result = data as unknown as {
        success: boolean;
        error?: string;
        message?: string;
        lead_id?: string;
        duplicate_lead_id?: string;
        duplicate_type?: string;
      };

      if (!result.success) {
        const customError = new Error(result.message || 'Conversion failed') as Error & {
          code?: string;
          duplicateLeadId?: string;
          duplicateType?: string;
        };
        customError.code = result.error;
        customError.duplicateLeadId = result.duplicate_lead_id;
        customError.duplicateType = result.duplicate_type;
        throw customError;
      }

      return { leadId: result.lead_id, prospectId: params.prospectId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Prospect converted to Lead' });
    },
    onError: (error: Error & { code?: string }) => {
      // Don't show toast for duplicate errors - let the dialog handle it
      if (error.code !== 'DUPLICATE_MOBILE' && error.code !== 'DUPLICATE_EMAIL') {
        toast({ title: 'Failed to convert prospect', description: error.message, variant: 'destructive' });
      }
    },
  });

  // Get stats
  const { data: stats } = useQuery({
    queryKey: ['ai-prospects-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_prospects')
        .select('lead_classification, intent_level, status');
      
      if (error) throw error;

      return {
        total: data.length,
        hot: data.filter(p => p.lead_classification === 'hot').length,
        warm: data.filter(p => p.lead_classification === 'warm').length,
        cold: data.filter(p => p.lead_classification === 'cold').length,
        highIntent: data.filter(p => p.intent_level === 'high').length,
        enriched: data.filter(p => p.status === 'enriched').length,
        converted: data.filter(p => p.status === 'converted').length,
      };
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
