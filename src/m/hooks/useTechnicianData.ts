import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cacheRows, getCached, queueMutation } from '@/m/offline/db';
import { flushQueue } from '@/m/offline/syncQueue';
import { useToast } from '@/hooks/use-toast';

const isOnline = () => typeof navigator !== 'undefined' ? navigator.onLine : true;

export const useMyTickets = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['m', 'tickets', user?.id],
    queryFn: async () => {
      if (!user) return [];
      if (!isOnline()) return getCached('tickets');
      const { data, error } = await supabase
        .from('support_tickets')
        .select('id, ticket_number, subject, status, priority, sla_deadline, sla_breached, assigned_to, client_id, created_at, updated_at, description')
        .eq('assigned_to', user.id)
        .eq('is_archived', false)
        .order('updated_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      await cacheRows('tickets', data || []);
      return data || [];
    },
    staleTime: 30000,
  });
};

export const useMyVisits = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['m', 'visits', user?.id],
    queryFn: async () => {
      if (!user) return [];
      if (!isOnline()) return getCached('visits');
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('*')
        .eq('assigned_user_id', user.id)
        .gte('visit_date', today)
        .order('scheduled_time', { ascending: true })
        .limit(100);
      if (error) throw error;
      await cacheRows('visits', data || []);
      return data || [];
    },
    staleTime: 30000,
  });
};

export const usePendingApprovals = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['m', 'approvals', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('mobile_approvals')
        .select('*')
        .eq('approver_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    staleTime: 15000,
  });
};

export const useUpdateTicket = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, any> }) => {
      if (!isOnline()) {
        await queueMutation({ table: 'support_tickets', op: 'update', payload: patch, match: { id } });
        toast({ title: 'Saved offline', description: 'Will sync when you\'re back online.' });
        return { offline: true };
      }
      const { error } = await supabase.from('support_tickets').update(patch).eq('id', id);
      if (error) throw error;
      return { offline: false };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['m', 'tickets'] }),
  });
};

export const useDecideApproval = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: 'approved' | 'rejected'; reason?: string }) => {
      const patch = { status, decision_reason: reason || null, decided_at: new Date().toISOString() };
      if (!isOnline()) {
        await queueMutation({ table: 'mobile_approvals', op: 'update', payload: patch, match: { id } });
        return { offline: true };
      }
      const { error } = await supabase.from('mobile_approvals').update(patch).eq('id', id);
      if (error) throw error;
      void flushQueue();
      return { offline: false };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['m', 'approvals'] }),
  });
};

export const useCheckInVisit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, lat, lng }: { id: string; lat: number; lng: number }) => {
      const patch = { check_in_time: new Date().toISOString(), check_in_lat: lat, check_in_lng: lng, status: 'in_progress' };
      if (!isOnline()) {
        await queueMutation({ table: 'field_service_visits', op: 'update', payload: patch, match: { id } });
        return;
      }
      const { error } = await supabase.from('field_service_visits').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['m', 'visits'] }),
  });
};

export const useCheckOutVisit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, lat, lng, summary, signatureUrl }: { id: string; lat: number; lng: number; summary?: string; signatureUrl?: string }) => {
      const patch: any = {
        check_out_time: new Date().toISOString(),
        check_out_lat: lat, check_out_lng: lng,
        status: 'completed',
        work_done_summary: summary || null,
        customer_signature: !!signatureUrl,
        customer_signature_url: signatureUrl || null,
      };
      if (!isOnline()) {
        await queueMutation({ table: 'field_service_visits', op: 'update', payload: patch, match: { id } });
        return;
      }
      const { error } = await supabase.from('field_service_visits').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['m', 'visits'] }),
  });
};
