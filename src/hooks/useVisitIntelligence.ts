import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Cast helper — new tables may not yet appear in generated types
const sb = supabase as any;

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
export type LinkedModule =
  | 'lead' | 'deal' | 'project' | 'ticket' | 'candidate'
  | 'vendor' | 'asset' | 'amc_contract' | 'invoice' | 'quotation' | 'client';

export interface VisitLink {
  id: string;
  tenant_id: string;
  visit_id: string;
  linked_module: LinkedModule;
  linked_record_id: string;
  link_type: 'primary' | 'related' | 'spawned' | 'reference';
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

export interface VisitParticipant {
  id: string;
  tenant_id: string;
  visit_id: string;
  user_id: string | null;
  external_name: string | null;
  external_email: string | null;
  external_phone: string | null;
  external_company: string | null;
  role: 'organizer' | 'attendee' | 'observer' | 'client' | 'vendor';
  attendance_status: 'invited' | 'accepted' | 'declined' | 'attended' | 'no_show';
  is_internal: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisitMom {
  id: string;
  tenant_id: string;
  visit_id: string;
  agenda: string | null;
  discussion: string | null;
  decisions: string | null;
  next_steps: string | null;
  client_sentiment: 'positive' | 'neutral' | 'negative' | 'mixed' | null;
  outcome: 'successful' | 'inconclusive' | 'follow_up_required' | 'lost' | null;
  ai_summary: string | null;
  ai_action_items: any[];
  ai_keywords: string[];
  shared_with_client: boolean;
  shared_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisitFollowup {
  id: string;
  tenant_id: string;
  visit_id: string;
  title: string;
  description: string | null;
  assigned_to: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  linked_module: string | null;
  linked_record_id: string | null;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// ─────────────────────────────────────────────────────────────
// visit_links
// ─────────────────────────────────────────────────────────────
export function useVisitLinks(visitId: string | undefined) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['visit_links', visitId],
    queryFn: async (): Promise<VisitLink[]> => {
      if (!visitId) return [];
      const { data, error } = await sb
        .from('visit_links')
        .select('*')
        .eq('visit_id', visitId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as VisitLink[];
    },
    enabled: !!visitId,
  });

  const create = useMutation({
    mutationFn: async (payload: Omit<VisitLink, 'id' | 'tenant_id' | 'visit_id' | 'created_by' | 'created_at'>) => {
      const { data, error } = await sb.from('visit_links').insert({
        ...payload,
        visit_id: visitId,
        tenant_id: tenant?.id,
        created_by: user?.id,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['visit_links', visitId] });
      toast.success('Link added');
    },
    onError: (e: any) => toast.error(e.message || 'Failed to add link'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('visit_links').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['visit_links', visitId] });
      toast.success('Link removed');
    },
    onError: (e: any) => toast.error(e.message || 'Failed to remove'),
  });

  return { links: query.data || [], isLoading: query.isLoading, create, remove };
}

// ─────────────────────────────────────────────────────────────
// visit_participants
// ─────────────────────────────────────────────────────────────
export function useVisitParticipants(visitId: string | undefined) {
  const qc = useQueryClient();
  const { tenant } = useTenant();

  const query = useQuery({
    queryKey: ['visit_participants', visitId],
    queryFn: async (): Promise<VisitParticipant[]> => {
      if (!visitId) return [];
      const { data, error } = await sb
        .from('visit_participants')
        .select('*')
        .eq('visit_id', visitId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as VisitParticipant[];
    },
    enabled: !!visitId,
  });

  const create = useMutation({
    mutationFn: async (p: Partial<VisitParticipant>) => {
      const { data, error } = await sb.from('visit_participants').insert({
        ...p,
        visit_id: visitId,
        tenant_id: tenant?.id,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['visit_participants', visitId] });
      toast.success('Participant added');
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<VisitParticipant> }) => {
      const { error } = await sb.from('visit_participants').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visit_participants', visitId] }),
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('visit_participants').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visit_participants', visitId] }),
  });

  return { participants: query.data || [], isLoading: query.isLoading, create, update, remove };
}

// ─────────────────────────────────────────────────────────────
// visit_mom (1:1)
// ─────────────────────────────────────────────────────────────
export function useVisitMom(visitId: string | undefined) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['visit_mom', visitId],
    queryFn: async (): Promise<VisitMom | null> => {
      if (!visitId) return null;
      const { data, error } = await sb
        .from('visit_mom')
        .select('*')
        .eq('visit_id', visitId)
        .maybeSingle();
      if (error) throw error;
      return (data || null) as VisitMom | null;
    },
    enabled: !!visitId,
  });

  const upsert = useMutation({
    mutationFn: async (patch: Partial<VisitMom>) => {
      const existing = query.data;
      if (existing) {
        const { error } = await sb.from('visit_mom').update(patch).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('visit_mom').insert({
          ...patch,
          visit_id: visitId,
          tenant_id: tenant?.id,
          created_by: user?.id,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['visit_mom', visitId] });
      toast.success('Meeting notes saved');
    },
    onError: (e: any) => toast.error(e.message || 'Failed to save'),
  });

  return { mom: query.data, isLoading: query.isLoading, upsert };
}

// ─────────────────────────────────────────────────────────────
// visit_followups
// ─────────────────────────────────────────────────────────────
export function useVisitFollowups(visitId: string | undefined) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['visit_followups', visitId],
    queryFn: async (): Promise<VisitFollowup[]> => {
      if (!visitId) return [];
      const { data, error } = await sb
        .from('visit_followups')
        .select('*')
        .eq('visit_id', visitId)
        .order('due_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data || []) as VisitFollowup[];
    },
    enabled: !!visitId,
  });

  const create = useMutation({
    mutationFn: async (p: Partial<VisitFollowup>) => {
      const { error } = await sb.from('visit_followups').insert({
        ...p,
        visit_id: visitId,
        tenant_id: tenant?.id,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['visit_followups', visitId] });
      toast.success('Follow-up added');
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<VisitFollowup> }) => {
      if (patch.status === 'completed' && !patch.completed_at) {
        patch.completed_at = new Date().toISOString();
        patch.completed_by = user?.id || null;
      }
      const { error } = await sb.from('visit_followups').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visit_followups', visitId] }),
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('visit_followups').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visit_followups', visitId] }),
  });

  return { followups: query.data || [], isLoading: query.isLoading, create, update, remove };
}
