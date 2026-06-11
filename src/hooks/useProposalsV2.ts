// useProposalsV2 — CRUD + AI section generation for Proposal Builder 2.0
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export type ProposalV2Status =
  | 'draft' | 'internal_review' | 'management_approval' | 'customer_shared'
  | 'customer_accepted' | 'customer_rejected' | 'won' | 'lost';

export type ProposalV2Template =
  | 'software_development' | 'crm' | 'erp' | 'itsm' | 'cloud_services'
  | 'cyber_security' | 'managed_services' | 'consulting' | 'training'
  | 'amc' | 'recruitment' | 'generic';

export interface ProposalV2 {
  id: string;
  tenant_id: string;
  proposal_number: number;
  title: string;
  template: ProposalV2Template;
  status: ProposalV2Status;
  version_number: number;
  source_type?: string | null;
  source_id?: string | null;
  client_id?: string | null;
  client_company?: string | null;
  client_contact_name?: string | null;
  client_email?: string | null;
  client_mobile?: string | null;
  client_address?: string | null;
  client_website?: string | null;
  client_gst?: string | null;
  client_industry?: string | null;
  client_category?: string | null;
  account_manager_id?: string | null;
  currency: string;
  subtotal: number;
  discount: number;
  tax: number;
  total_amount: number;
  recurring_amount: number;
  valid_until?: string | null;
  prepared_by?: string | null;
  prepared_for?: string | null;
  metadata: Record<string, any>;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export const useProposalsV2List = () => {
  return useQuery({
    queryKey: ['proposals-v2'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('proposals_v2')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as ProposalV2[];
    },
  });
};

export const useProposalV2 = (id?: string) => {
  return useQuery({
    queryKey: ['proposal-v2', id],
    enabled: !!id,
    queryFn: async () => {
      const [main, sections, items, phases, options] = await Promise.all([
        (supabase as any).from('proposals_v2').select('*').eq('id', id).maybeSingle(),
        (supabase as any).from('proposal_v2_sections').select('*').eq('proposal_id', id).order('display_order'),
        (supabase as any).from('proposal_v2_line_items').select('*').eq('proposal_id', id).order('display_order'),
        (supabase as any).from('proposal_v2_phases').select('*').eq('proposal_id', id).order('display_order'),
        (supabase as any).from('proposal_v2_pricing_options').select('*').eq('proposal_id', id).order('display_order'),
      ]);
      if (main.error) throw main.error;
      return {
        proposal: main.data as ProposalV2,
        sections: sections.data || [],
        line_items: items.data || [],
        phases: phases.data || [],
        pricing_options: options.data || [],
      };
    },
  });
};

export const useCreateProposalV2 = () => {
  const qc = useQueryClient();
  const { tenantId, user } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      title: string;
      template?: ProposalV2Template;
      source_type?: string;
      source_id?: string;
      client_snapshot?: Partial<ProposalV2>;
      currency?: string;
    }) => {
      if (!tenantId) throw new Error('No tenant');
      const { data, error } = await (supabase as any)
        .from('proposals_v2')
        .insert({
          tenant_id: tenantId,
          title: input.title,
          template: input.template || 'generic',
          source_type: input.source_type,
          source_id: input.source_id,
          currency: input.currency || 'INR',
          created_by: user?.id,
          ...input.client_snapshot,
        })
        .select()
        .single();
      if (error) throw error;
      return data as ProposalV2;
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['proposals-v2'] });
      toast.success(`Proposal #${p.proposal_number} created`);
    },
    onError: (e: any) => toast.error(e.message || 'Failed to create proposal'),
  });
};

export const useUpdateProposalV2 = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ProposalV2> }) => {
      const { data, error } = await (supabase as any)
        .from('proposals_v2').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['proposal-v2', v.id] });
      qc.invalidateQueries({ queryKey: ['proposals-v2'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeleteProposalV2 = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('proposals_v2').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['proposals-v2'] });
      toast.success('Proposal deleted');
    },
  });
};

export const useUpsertSection = () => {
  const qc = useQueryClient();
  const { tenantId } = useAuth();
  return useMutation({
    mutationFn: async (input: { id?: string; proposal_id: string; section_key: string; title: string; content: any; display_order?: number; is_enabled?: boolean }) => {
      if (!tenantId) throw new Error('No tenant');
      const payload = { ...input, tenant_id: tenantId };
      const { data, error } = input.id
        ? await (supabase as any).from('proposal_v2_sections').update(payload).eq('id', input.id).select().single()
        : await (supabase as any).from('proposal_v2_sections').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['proposal-v2', v.proposal_id] }),
    onError: (e: any) => toast.error(e.message),
  });
};

export const useUpsertLineItem = () => {
  const qc = useQueryClient();
  const { tenantId } = useAuth();
  return useMutation({
    mutationFn: async (input: any) => {
      if (!tenantId) throw new Error('No tenant');
      const lineTotal =
        (Number(input.quantity || 0) * Number(input.unit_price || 0)) *
        (1 - Number(input.discount_percent || 0) / 100) *
        (1 + Number(input.tax_percent || 0) / 100);
      const payload = { ...input, tenant_id: tenantId, line_total: Math.round(lineTotal * 100) / 100 };
      const { data, error } = input.id
        ? await (supabase as any).from('proposal_v2_line_items').update(payload).eq('id', input.id).select().single()
        : await (supabase as any).from('proposal_v2_line_items').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['proposal-v2', v.proposal_id] }),
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeleteLineItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, proposal_id }: { id: string; proposal_id: string }) => {
      const { error } = await (supabase as any).from('proposal_v2_line_items').delete().eq('id', id);
      if (error) throw error;
      return proposal_id;
    },
    onSuccess: (pid) => qc.invalidateQueries({ queryKey: ['proposal-v2', pid] }),
  });
};

export const useUpsertPhase = () => {
  const qc = useQueryClient();
  const { tenantId } = useAuth();
  return useMutation({
    mutationFn: async (input: any) => {
      if (!tenantId) throw new Error('No tenant');
      const payload = { ...input, tenant_id: tenantId };
      const { data, error } = input.id
        ? await (supabase as any).from('proposal_v2_phases').update(payload).eq('id', input.id).select().single()
        : await (supabase as any).from('proposal_v2_phases').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['proposal-v2', v.proposal_id] }),
  });
};

export const useDeletePhase = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, proposal_id }: { id: string; proposal_id: string }) => {
      const { error } = await (supabase as any).from('proposal_v2_phases').delete().eq('id', id);
      if (error) throw error;
      return proposal_id;
    },
    onSuccess: (pid) => qc.invalidateQueries({ queryKey: ['proposal-v2', pid] }),
  });
};

export const useGenerateAISection = () => {
  return useMutation({
    mutationFn: async (input: {
      section_key: string;
      source_type?: string;
      source_id?: string;
      brief?: string;
      client_name?: string;
      industry?: string;
      template?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('proposal-ai-generate', { body: input });
      if (error) throw error;
      if (!(data as any)?.success) throw new Error((data as any)?.error || 'AI generation failed');
      return (data as any).section as { title: string; body: string; bullets: string[]; ai_generated: true };
    },
    onError: (e: any) => toast.error(e.message || 'AI failed'),
  });
};

// Auto-pull a client snapshot for a chosen source entity
export const fetchSourceSnapshot = async (
  source_type: 'lead' | 'deal' | 'prospect' | 'client',
  source_id: string,
): Promise<Partial<ProposalV2>> => {
  if (source_type === 'lead') {
    const { data } = await (supabase as any).from('leads').select('*').eq('id', source_id).maybeSingle();
    if (!data) return {};
    return {
      client_company: data.business_name,
      client_contact_name: data.contact_person,
      client_email: data.email,
      client_mobile: data.mobile,
      client_address: [data.address, data.city].filter(Boolean).join(', '),
      client_industry: data.industry,
    };
  }
  if (source_type === 'deal') {
    const { data } = await (supabase as any).from('closures').select('*').eq('id', source_id).maybeSingle();
    if (!data) return {};
    return {
      client_company: data.business_name || data.client_name,
      client_contact_name: data.contact_person,
      client_email: data.email,
      client_mobile: data.mobile,
    };
  }
  if (source_type === 'prospect') {
    const { data } = await (supabase as any).from('prospects').select('*').eq('id', source_id).maybeSingle();
    if (!data) return {};
    return {
      client_company: data.business_name,
      client_contact_name: data.contact_person,
      client_email: data.email,
      client_mobile: data.mobile,
      client_industry: data.industry,
    };
  }
  if (source_type === 'client') {
    const { data } = await (supabase as any).from('clients').select('*').eq('id', source_id).maybeSingle();
    if (!data) return {};
    return {
      client_id: data.id,
      client_company: data.company_name,
      client_contact_name: data.primary_contact_name,
      client_email: data.primary_contact_email,
      client_mobile: data.primary_contact_phone,
      client_address: data.address,
      client_website: data.website,
      client_gst: data.gst_number,
      client_industry: data.industry,
    };
  }
  return {};
};
