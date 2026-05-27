import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const tables = ['meeting_participants', 'meeting_notes', 'meeting_mom', 'meeting_actions', 'meeting_attachments'] as const;
type ChildTable = typeof tables[number];

function useMeetingChild<T = any>(table: ChildTable, meetingId?: string) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  const list = useQuery({
    queryKey: [table, meetingId],
    enabled: !!meetingId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from(table)
        .select('*')
        .eq('meeting_id', meetingId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as T[];
    },
  });

  const create = useMutation({
    mutationFn: async (payload: any) => {
      if (!tenantId || !meetingId) throw new Error('Missing context');
      const { data, error } = await (supabase as any)
        .from(table)
        .insert({ ...payload, meeting_id: meetingId, tenant_id: tenantId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table, meetingId] }),
    onError: (e: any) => toast.error(e.message),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...payload }: any) => {
      const { error } = await (supabase as any).from(table).update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table, meetingId] }),
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from(table).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table, meetingId] }),
    onError: (e: any) => toast.error(e.message),
  });

  return { items: list.data || [], isLoading: list.isLoading, create: create.mutate, update: update.mutate, remove: remove.mutate };
}

export const useMeetingParticipants = (id?: string) => useMeetingChild('meeting_participants', id);
export const useMeetingNotes = (id?: string) => useMeetingChild('meeting_notes', id);
export const useMeetingMOM = (id?: string) => useMeetingChild('meeting_mom', id);
export const useMeetingActions = (id?: string) => useMeetingChild('meeting_actions', id);
export const useMeetingAttachments = (id?: string) => useMeetingChild('meeting_attachments', id);

export function useEntityMeetings(entityType?: string, entityId?: string) {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['entity_meetings', entityType, entityId],
    enabled: !!entityType && !!entityId && !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('meetings')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('start_time', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: any) => {
      if (!tenant?.id || !user?.id) throw new Error('Missing context');
      const { data, error } = await (supabase as any)
        .from('meetings')
        .insert({ ...payload, tenant_id: tenant.id, created_by: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (m: any) => {
      qc.invalidateQueries({ queryKey: ['entity_meetings'] });
      qc.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting created');
      return m;
    },
    onError: (e: any) => toast.error(e.message),
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: any) => {
      const { error } = await (supabase as any).from('meetings').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entity_meetings'] });
      qc.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting updated');
    },
    onError: (e: any) => toast.error(e.message),
  });
}
