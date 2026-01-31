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

  // Convert prospect to lead
  const convertToLead = useMutation({
    mutationFn: async (prospectId: string) => {
      const prospect = prospects?.find(p => p.id === prospectId);
      if (!prospect) throw new Error('Prospect not found');

      // Create lead from prospect - get current user for sales_executive_id
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const leadInsertData = {
        business_name: prospect.company_name,
        contact_person: prospect.primary_contact_name || '',
        mobile: prospect.primary_contact_phone || '',
        client_email: prospect.primary_contact_email,
        city: prospect.city,
        lead_source: 'telecalling' as const,
        client_category: 'local_service' as const, // Default category
        sales_executive_id: user.id,
        source_channel_detail: `AI Prospect - Score: ${prospect.lead_score}`,
        remarks: prospect.ai_research_summary,
      };

      const { data: lead, error: leadError } = await supabase
        .from('leads')
        .insert([leadInsertData])
        .select()
        .single();

      if (leadError) throw leadError;

      // Update prospect status
      await supabase
        .from('ai_prospects')
        .update({ 
          status: 'converted' as const,
          converted_lead_id: lead.id,
          converted_at: new Date().toISOString(),
        })
        .eq('id', prospectId);

      return lead;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Prospect converted to Lead' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to convert prospect', description: error.message, variant: 'destructive' });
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
