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

// ====================== Share / Portal ======================
const randomToken = () => {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 40);
};

export const useShareProposalV2 = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, expiresInDays = 30 }: { id: string; expiresInDays?: number }) => {
      const token = randomToken();
      const expiresAt = new Date(Date.now() + expiresInDays * 24 * 3600 * 1000).toISOString();
      const { data, error } = await (supabase as any)
        .from('proposals_v2')
        .update({
          share_token: token,
          share_expires_at: expiresAt,
          shared_at: new Date().toISOString(),
          status: 'customer_shared',
        })
        .eq('id', id).select().single();
      if (error) throw error;
      const url = `${window.location.origin}/p/proposal/${token}`;
      return { proposal: data, url };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['proposal-v2', res.proposal.id] });
      qc.invalidateQueries({ queryKey: ['proposals-v2'] });
      toast.success('Share link created');
    },
    onError: (e: any) => toast.error(e.message || 'Failed to share'),
  });
};

export const useRevokeShareV2 = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('proposals_v2')
        .update({ share_token: null, share_expires_at: null })
        .eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['proposal-v2', id] });
      toast.success('Share link revoked');
    },
  });
};

// Public, token-based fetch (used by portal). Anon SELECT policies grant access.
export const usePortalProposalV2 = (token?: string) => {
  return useQuery({
    queryKey: ['proposal-v2-portal', token],
    enabled: !!token,
    queryFn: async () => {
      const main = await (supabase as any)
        .from('proposals_v2').select('*').eq('share_token', token).maybeSingle();
      if (main.error) throw main.error;
      if (!main.data) throw new Error('Invalid or expired link');
      const pid = main.data.id;
      const [sections, items, phases] = await Promise.all([
        (supabase as any).from('proposal_v2_sections').select('*').eq('proposal_id', pid).order('display_order'),
        (supabase as any).from('proposal_v2_line_items').select('*').eq('proposal_id', pid).order('display_order'),
        (supabase as any).from('proposal_v2_phases').select('*').eq('proposal_id', pid).order('display_order'),
      ]);
      // log view
      try {
        await (supabase as any).from('proposal_v2_portal_views').insert({
          proposal_id: pid,
          tenant_id: main.data.tenant_id,
          share_token: token,
          action: 'view',
          user_agent: navigator.userAgent,
        });
        await (supabase as any).from('proposals_v2').update({
          view_count: (Number(main.data.view_count) || 0) + 1,
          last_viewed_at: new Date().toISOString(),
        }).eq('id', pid);
      } catch {}
      return {
        proposal: main.data,
        sections: sections.data || [],
        line_items: items.data || [],
        phases: phases.data || [],
      };
    },
  });
};

export const usePortalRespond = () => {
  return useMutation({
    mutationFn: async ({ token, action, notes }: { token: string; action: 'accept' | 'reject' | 'changes'; notes?: string }) => {
      const { data: prop, error: pe } = await (supabase as any)
        .from('proposals_v2').select('id, tenant_id').eq('share_token', token).maybeSingle();
      if (pe || !prop) throw new Error('Invalid link');
      await (supabase as any).from('proposal_v2_portal_views').insert({
        proposal_id: prop.id, tenant_id: prop.tenant_id, share_token: token, action,
        metadata: notes ? { notes } : {},
      });
      const patch: any = { customer_response_notes: notes || null };
      if (action === 'accept') { patch.status = 'customer_accepted'; patch.accepted_at = new Date().toISOString(); }
      if (action === 'reject') { patch.status = 'customer_rejected'; patch.rejected_at = new Date().toISOString(); }
      const { error } = await (supabase as any).from('proposals_v2').update(patch).eq('id', prop.id);
      if (error) throw error;
      return action;
    },
    onSuccess: (action) => {
      toast.success(
        action === 'accept' ? 'Proposal accepted — thank you!' :
        action === 'reject' ? 'Response recorded' :
        'Change request sent'
      );
    },
    onError: (e: any) => toast.error(e.message || 'Failed to submit'),
  });
};

// ====================== Approval Workflow ======================
type WorkflowAction =
  | 'submit_internal_review' | 'submit_management_approval'
  | 'approve' | 'reject_internal' | 'mark_won' | 'mark_lost';

const NEXT_STATUS: Record<WorkflowAction, ProposalV2Status> = {
  submit_internal_review: 'internal_review',
  submit_management_approval: 'management_approval',
  approve: 'customer_shared',
  reject_internal: 'draft',
  mark_won: 'won',
  mark_lost: 'lost',
};

export const useWorkflowEvents = (proposalId?: string) => {
  return useQuery({
    queryKey: ['proposal-v2-workflow', proposalId],
    enabled: !!proposalId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('proposal_v2_workflow_events')
        .select('*').eq('proposal_id', proposalId).order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
};

export const useTransitionProposalV2 = () => {
  const qc = useQueryClient();
  const { user, tenantId } = useAuth();
  return useMutation({
    mutationFn: async ({ id, action, notes, currentStatus }: {
      id: string; action: WorkflowAction; notes?: string; currentStatus: ProposalV2Status;
    }) => {
      if (!tenantId) throw new Error('No tenant');
      const toStatus = NEXT_STATUS[action];
      const { error: upErr } = await (supabase as any)
        .from('proposals_v2').update({ status: toStatus }).eq('id', id);
      if (upErr) throw upErr;
      await (supabase as any).from('proposal_v2_workflow_events').insert({
        proposal_id: id, tenant_id: tenantId,
        event_type: action, from_status: currentStatus, to_status: toStatus,
        actor_id: user?.id, actor_name: user?.email, actor_email: user?.email, notes,
      });
      return { id, toStatus };
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['proposal-v2', r.id] });
      qc.invalidateQueries({ queryKey: ['proposal-v2-workflow', r.id] });
      qc.invalidateQueries({ queryKey: ['proposals-v2'] });
      toast.success(`Status updated → ${r.toStatus.replace(/_/g, ' ')}`);
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useProposalSignatures = (proposalId?: string) => {
  return useQuery({
    queryKey: ['proposal-v2-signatures', proposalId],
    enabled: !!proposalId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('proposal_v2_signatures').select('*').eq('proposal_id', proposalId)
        .order('signed_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
};

// Portal (anon) e-sign helpers — call via invoke (verify_jwt=false)
export const useRequestEsignOtp = () => useMutation({
  mutationFn: async (input: { share_token: string; signer_email: string }) => {
    const { data, error } = await supabase.functions.invoke('proposal-v2-esign', {
      body: { action: 'send_otp', ...input },
    });
    if (error) throw error;
    if ((data as any)?.error) throw new Error((data as any).error);
    return data;
  },
  onError: (e: any) => toast.error(e.message || 'Failed to send OTP'),
});

export const useVerifyEsign = () => useMutation({
  mutationFn: async (input: {
    share_token: string; signer_email: string; signer_name: string;
    signer_title?: string; otp: string; signature_image: string;
  }) => {
    const { data, error } = await supabase.functions.invoke('proposal-v2-esign', {
      body: { action: 'verify_and_sign', ...input },
    });
    if (error) throw error;
    if ((data as any)?.error) throw new Error((data as any).error);
    return data;
  },
  onError: (e: any) => toast.error(e.message || 'Verification failed'),
});
