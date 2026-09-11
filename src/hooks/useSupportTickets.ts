import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fireItsmNotify } from '@/lib/itsmNotify';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed';

export interface SupportTicket {
  id: string;
  ticket_number: string;
  subject: string;
  description?: string;
  client_id?: string;
  service_id?: string;
  closure_id?: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to?: string;
  sla_hours: number;
  sla_deadline?: string;
  sla_breached: boolean;
  raised_by: string;
  raised_by_type: 'staff' | 'client';
  resolved_at?: string;
  resolved_by?: string;
  resolution_notes?: string;
  tenant_id?: string;
  created_at: string;
  updated_at: string;
  client?: { business_name: string };
  service?: { name: string };
  assignee?: { full_name: string };
  raiser?: { full_name: string };
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  content: string;
  is_internal: boolean;
  attachments: unknown[];
  created_at: string;
  author?: { full_name: string };
}

export const useSupportTickets = (filters?: {
  status?: TicketStatus[];
  priority?: TicketPriority[];
  clientId?: string;
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['support-tickets', filters],
    queryFn: async () => {
      let query = supabase
        .from('support_tickets')
        .select(`
          *,
          client:clients(business_name),
          service:services(name)
        `)
        .order('created_at', { ascending: false });

      if (filters?.status?.length) {
        query = query.in('status', filters.status);
      }
      if (filters?.priority?.length) {
        query = query.in('priority', filters.priority);
      }
      if (filters?.clientId) {
        query = query.eq('client_id', filters.clientId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as SupportTicket[];
    },
    enabled: !!user,
  });

  const createTicket = useMutation({
    mutationFn: async (ticket: Partial<SupportTicket>) => {
      const payload: any = {
        subject: ticket.subject || '',
        description: ticket.description,
        client_id: ticket.client_id,
        service_id: ticket.service_id,
        closure_id: ticket.closure_id,
        priority: ticket.priority || 'medium',
        assigned_to: ticket.assigned_to,
        sla_hours: ticket.sla_hours || 24,
        raised_by: user?.id || '',
        raised_by_type: role === 'client' ? 'client' : 'staff',
      };
      if (ticket.ticket_number) {
        payload.ticket_number = ticket.ticket_number;
      }
      
      const { data: insertData, error: insertError } = await supabase
        .from('support_tickets')
        .insert([payload])
        .select()
        .single();
      if (insertError) throw insertError;
      if (insertData?.id) {
        fireItsmNotify({ event_key: insertData.assigned_to ? 'ticket.assigned' : 'ticket.created', ticket_id: insertData.id, actor_user_id: user?.id }).catch(() => {});
      }
      return insertData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      toast({ title: 'Ticket created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create ticket', description: error.message, variant: 'destructive' });
    },
  });

  const updateTicket = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SupportTicket> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...updates };
      if (updates.status === 'resolved') {
        updateData.resolved_at = new Date().toISOString();
        updateData.resolved_by = user?.id;
      }
      const { data, error } = await supabase
        .from('support_tickets')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      if (updates.assigned_to) {
        fireItsmNotify({ event_key: 'ticket.assigned', ticket_id: id, actor_user_id: user?.id }).catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      toast({ title: 'Ticket updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update ticket', description: error.message, variant: 'destructive' });
    },
  });

  const ticketStats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'open').length,
    inProgress: tickets.filter(t => t.status === 'in_progress').length,
    breached: tickets.filter(t => t.sla_breached).length,
    resolved: tickets.filter(t => t.status === 'resolved').length,
  };

  return {
    tickets,
    isLoading,
    createTicket,
    updateTicket,
    ticketStats,
  };
};

export const useTicketComments = (ticketId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['ticket-comments', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_comments')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as unknown as TicketComment[];
    },
    enabled: !!ticketId,
  });

  const addComment = useMutation({
    mutationFn: async ({ content, isInternal }: { content: string; isInternal?: boolean }) => {
      const { data, error } = await supabase
        .from('ticket_comments')
        .insert({
          ticket_id: ticketId,
          author_id: user?.id,
          content,
          is_internal: isInternal || false,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket-comments', ticketId] });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add comment', description: error.message, variant: 'destructive' });
    },
  });

  return { comments, isLoading, addComment };
};
