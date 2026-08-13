import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { differenceInHours, differenceInMinutes } from 'date-fns';
import { fireItsmNotify } from '@/lib/itsmNotify';

export interface ITTicket {
  id: string;
  tenant_id: string;
  ticket_number: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  source: string;
  alert_id: string | null;
  asset_id: string | null;
  device_id: string | null;
  client_id: string | null;
  contract_id: string | null;
  assigned_to: string | null;
  assigned_team: string | null;
  sla_hours: number;
  sla_response_hours: number;
  sla_started_at: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  sla_status: string;
  sla_response_status: string;
  escalated: boolean;
  escalated_at: string | null;
  escalation_level: number;
  resolution_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assigned_user_name?: string;
}

// SLA hours by priority
const SLA_MAP: Record<string, { resolution: number; response: number }> = {
  critical: { resolution: 2, response: 0.5 },
  high: { resolution: 4, response: 1 },
  medium: { resolution: 8, response: 2 },
  low: { resolution: 24, response: 4 },
};

export const getSLAInfo = (ticket: ITTicket) => {
  const now = new Date();
  const started = ticket.sla_started_at ? new Date(ticket.sla_started_at) : new Date(ticket.created_at);
  const elapsedHours = differenceInMinutes(now, started) / 60;
  const remainingHours = ticket.sla_hours - elapsedHours;
  const percentUsed = Math.min((elapsedHours / ticket.sla_hours) * 100, 100);

  let status: 'on_track' | 'at_risk' | 'breached' = 'on_track';
  if (ticket.resolved_at) {
    const resolvedHours = differenceInMinutes(new Date(ticket.resolved_at), started) / 60;
    status = resolvedHours <= ticket.sla_hours ? 'on_track' : 'breached';
  } else if (remainingHours <= 0) {
    status = 'breached';
  } else if (remainingHours <= ticket.sla_hours * 0.25) {
    status = 'at_risk';
  }

  // Response SLA
  let responseStatus: 'met' | 'pending' | 'breached' = 'pending';
  if (ticket.first_response_at) {
    const responseHours = differenceInMinutes(new Date(ticket.first_response_at), started) / 60;
    responseStatus = responseHours <= ticket.sla_response_hours ? 'met' : 'breached';
  } else if (elapsedHours > ticket.sla_response_hours) {
    responseStatus = 'breached';
  }

  return { elapsedHours, remainingHours, percentUsed, status, responseStatus };
};

export const useITTickets = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['it-tickets', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('it_tickets')
        .select('*, profiles:assigned_to(full_name)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []).map((t: any) => ({
        ...t,
        assigned_user_name: t.profiles?.full_name || null,
      })) as ITTicket[];
    },
    enabled: !!tenant?.id,
  });
};

export const useCreateITTicket = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (ticket: Partial<ITTicket>) => {
      const { data: user } = await supabase.auth.getUser();
      const now = new Date().toISOString();
      const priority = ticket.priority || 'medium';
      const sla = SLA_MAP[priority] || SLA_MAP.medium;
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;

      const { data, error } = await supabase
        .from('it_tickets')
        .insert({
          tenant_id: tenant!.id,
          ticket_number: ticketNumber,
          title: ticket.title,
          description: ticket.description,
          priority,
          status: 'open',
          source: ticket.source || 'manual',
          alert_id: ticket.alert_id || null,
          asset_id: ticket.asset_id || null,
          device_id: ticket.device_id || null,
          client_id: ticket.client_id || null,
          contract_id: ticket.contract_id || null,
          assigned_to: ticket.assigned_to || null,
          assigned_team: ticket.assigned_team || null,
          sla_hours: sla.resolution,
          sla_response_hours: sla.response,
          sla_started_at: now,
          sla_status: 'on_track',
          sla_response_status: 'pending',
          created_by: user.user?.id,
        } as any)
        .select()
        .single();
      if (error) throw error;
      if (data?.id) {
        fireItsmNotify({ event_key: 'ticket.created', ticket_id: data.id, actor_user_id: user.user?.id }).catch(() => {});
        if (ticket.assigned_to) {
          fireItsmNotify({ event_key: 'ticket.assigned', ticket_id: data.id, actor_user_id: user.user?.id }).catch(() => {});
        }
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['it-tickets'] });
      toast({ title: 'Ticket created' });
    },
    onError: (e) => {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    },
  });
};

export const useCreateTicketFromAlert = () => {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (alert: { id: string; title: string; description: string | null; severity: string; source_id: string | null; asset_id: string | null }) => {
      const { data: user } = await supabase.auth.getUser();

      // Check if ticket already exists for this alert
      const { data: existing } = await supabase
        .from('it_tickets')
        .select('id')
        .eq('alert_id', alert.id)
        .maybeSingle();

      if (existing) throw new Error('Ticket already exists for this alert');

      const priorityMap: Record<string, string> = {
        critical: 'critical',
        high: 'high',
        medium: 'medium',
        low: 'low',
        info: 'low',
      };
      const priority = priorityMap[alert.severity] || 'medium';
      const sla = SLA_MAP[priority] || SLA_MAP.medium;
      const now = new Date().toISOString();
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;

      const { data, error } = await supabase
        .from('it_tickets')
        .insert({
          tenant_id: tenant!.id,
          ticket_number: ticketNumber,
          title: `[Auto] ${alert.title}`,
          description: alert.description,
          priority,
          status: 'open',
          source: 'auto_alert',
          alert_id: alert.id,
          device_id: alert.source_id,
          asset_id: alert.asset_id,
          sla_hours: sla.resolution,
          sla_response_hours: sla.response,
          sla_started_at: now,
          sla_status: 'on_track',
          sla_response_status: 'pending',
          created_by: user.user?.id,
        } as any)
        .select()
        .single();
      if (error) throw error;

      // Mark alert as having auto-created task
      await supabase.from('it_alerts').update({
        auto_task_created: true,
        task_id: data.id,
      }).eq('id', alert.id);

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['it-tickets'] });
      qc.invalidateQueries({ queryKey: ['it-alerts'] });
      toast({ title: '🎫 Auto-ticket created from alert' });
    },
    onError: (e) => {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    },
  });
};

export const useUpdateITTicket = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ITTicket> & { id: string }) => {
      const { error } = await supabase
        .from('it_tickets')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['it-tickets'] });
      toast({ title: 'Ticket updated' });
    },
    onError: (e) => {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    },
  });
};
