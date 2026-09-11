import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useItsmRole } from '@/hooks/useItsmRole';
import { notifyByRoles } from '@/lib/moduleNotifications';
import { fireItsmNotify } from '@/lib/itsmNotify';

// Static CC list — every ITSM ticket notification is also sent here.
const ITSM_STATIC_CC = ['support@cybaemtech.com'];

// Fetch the client's primary email for a given ticket so we can CC them
// on every status / assignment / comment notification.
const fetchClientEmail = async (clientId: string | null | undefined): Promise<string | null> => {
  if (!clientId) return null;
  try {
    const { data } = await supabase
      .from('clients')
      .select('email')
      .eq('id', clientId)
      .maybeSingle();
    return (data as any)?.email || null;
  } catch {
    return null;
  }
};

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'waiting_customer'
  | 'on_hold'
  | 'resolved'
  | 'closed';

export const TICKET_STATUSES: TicketStatus[] = [
  'open', 'assigned', 'in_progress', 'waiting_customer', 'on_hold', 'resolved', 'closed',
];

export const TICKET_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'critical'];

export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Open',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  waiting_customer: 'Waiting for Client',
  on_hold: 'On Hold',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
};

export interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string | null;
  client_id: string | null;
  category_id: string | null;
  subcategory: string | null;
  contact_person_name: string | null;
  contact_person_phone: string | null;
  contact_person_email: string | null;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to: string | null;
  raised_by: string;
  sla_hours: number;
  sla_deadline: string | null;
  sla_breached: boolean;
  response_sla_hours: number;
  response_breached: boolean;
  first_response_at: string | null;
  escalation_level: number;
  asset_id: string | null;
  amc_contract_id: string | null;
  source: string;
  due_date: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  is_archived: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  client?: { business_name: string } | null;
  assignee?: { full_name: string } | null;
}

export const useTickets = (filters?: {
  status?: TicketStatus[];
  priority?: TicketPriority[];
  search?: string;
  assignedTo?: string;
  categoryId?: string;
  clientId?: string;
}) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { scope } = useItsmRole();

  return useQuery({
    queryKey: ['itsm-tickets', tenantId, filters, scope, user?.id, user?.email],
    queryFn: async () => {
      // For non-admin "mine" scope, also include tickets the engineer is assigned to via
      // the support_ticket_assignees junction table (multi-engineer assignment),
      // or tickets matching contact_person_email / raised_by / assigned_to.
      let junctionTicketIds: string[] = [];
      if (scope === 'mine' && user?.id) {
        const { data: assignRows } = await supabase
          .from('support_ticket_assignees')
          .select('ticket_id')
          .eq('user_id', user.id);
        junctionTicketIds = (assignRows || []).map((r: any) => r.ticket_id);
      }

      let q = supabase
        .from('support_tickets')
        .select('*, client:clients(business_name)')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (scope === 'mine' && user?.id) {
        const orParts = [`assigned_to.eq.${user.id}`, `raised_by.eq.${user.id}`];
        if (user.email) {
          orParts.push(`contact_person_email.eq.${user.email}`);
        }
        if (junctionTicketIds.length) {
          orParts.push(`id.in.(${junctionTicketIds.join(',')})`);
        }
        q = q.or(orParts.join(','));
      }
      if (filters?.status?.length) q = q.in('status', filters.status);
      if (filters?.priority?.length) q = q.in('priority', filters.priority);
      if (filters?.assignedTo) {
        if (filters.assignedTo === 'unassigned') {
          q = q.is('assigned_to', null);
        } else {
          q = q.eq('assigned_to', filters.assignedTo);
        }
      }
      if (filters?.categoryId) q = q.eq('category_id', filters.categoryId);
      if (filters?.clientId) q = q.eq('client_id', filters.clientId);
      if (filters?.search) {
        q = q.or(`subject.ilike.%${filters.search}%,ticket_number.ilike.%${filters.search}%`);
      }

      const { data, error } = await q;
      if (error) throw error;

      if (!data || data.length === 0) return [];

      const ticketIds = data.map((t: any) => t.id);

      // Fetch junction assignees for these tickets to mirror multi-engineer assignment
      const { data: assignRows } = await supabase
        .from('support_ticket_assignees')
        .select('ticket_id, user_id')
        .in('ticket_id', ticketIds);

      const assigneesByTicket: Record<string, string[]> = {};
      (assignRows || []).forEach((r: any) => {
        if (!assigneesByTicket[r.ticket_id]) assigneesByTicket[r.ticket_id] = [];
        assigneesByTicket[r.ticket_id].push(r.user_id);
      });

      // Synchronize support_tickets assigned_to and status with support_ticket_assignees junction table
      const outOfSyncIdsToClean: string[] = [];

      // Automatically repair timestamp ticket_numbers in state & DB
      const standardNumbers = data
        .map((t: any) => {
          const m = String(t.ticket_number || '').match(/^TKT-(\d{1,6})$/);
          return m ? parseInt(m[1], 10) : 0;
        })
        .filter(n => n > 0);
      let maxSeq = Math.max(0, ...standardNumbers);

      const processedTickets = data.map((t: any) => {
        let currentTicket = { ...t };
        // If ticket has legacy timestamp number (e.g. TKT-178885...), normalize to sequential
        if (!currentTicket.ticket_number || currentTicket.ticket_number.length > 10 || currentTicket.ticket_number.startsWith('TKT-17')) {
          maxSeq += 1;
          const cleanNum = `TKT-${String(maxSeq).padStart(6, '0')}`;
          currentTicket.ticket_number = cleanNum;
          supabase
            .from('support_tickets')
            .update({ ticket_number: cleanNum })
            .eq('id', currentTicket.id)
            .then(({ error: numErr }) => {
              if (numErr) console.warn('[useTickets] Ticket number repair error:', numErr);
            });
        }

        const activeAssignees = assigneesByTicket[currentTicket.id] || [];
        if (activeAssignees.length === 0) {
          // If junction table has 0 assignees, ticket MUST be unassigned
          if (currentTicket.assigned_to !== null || currentTicket.status === 'assigned') {
            outOfSyncIdsToClean.push(currentTicket.id);
            return {
              ...currentTicket,
              assigned_to: null,
              status: currentTicket.status === 'assigned' ? 'open' : currentTicket.status,
            };
          }
        } else {
          // If junction table has assignees, ensure assigned_to mirrors primary assignee
          const primary = activeAssignees[0];
          if (currentTicket.assigned_to !== primary) {
            return {
              ...currentTicket,
              assigned_to: primary,
              status: (currentTicket.status === 'open' || currentTicket.status === 'new') ? 'assigned' : currentTicket.status,
            };
          }
        }
        return currentTicket;
      });

      // Fire background database repair for out-of-sync tickets
      if (outOfSyncIdsToClean.length > 0) {
        supabase
          .from('support_tickets')
          .update({ assigned_to: null, status: 'open', updated_at: new Date().toISOString() })
          .in('id', outOfSyncIdsToClean)
          .then(({ error: syncErr }) => {
            if (syncErr) console.warn('[useTickets] Background sync warning:', syncErr);
          });
      }

      return processedTickets as unknown as Ticket[];
    },
    enabled: !!tenantId && !!user?.id,
  });
};

export const useTicket = (id: string | undefined) => {
  return useQuery({
    queryKey: ['itsm-ticket', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*, client:clients(business_name)')
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Ticket | null;
    },
    enabled: !!id,
  });
};

export const useCreateTicket = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();

  return useMutation({
    mutationFn: async (input: Partial<Ticket> & { assigned_to_ids?: string[] }) => {
      const assignedIds = input.assigned_to_ids && input.assigned_to_ids.length > 0
        ? input.assigned_to_ids
        : (input.assigned_to ? [input.assigned_to] : []);
      const primaryAssignedTo = assignedIds[0] || null;

      const payload = {
        subject: input.subject || 'Untitled',
        description: input.description ?? null,
        client_id: input.client_id ?? null,
        company_id: (input as any).company_id ?? null,
        requester_user_id: (input as any).requester_user_id ?? null,
        category_id: input.category_id ?? null,
        subcategory: input.subcategory ?? null,
        subcategory_id: (input as any).subcategory_id ?? null,
        contact_person_name: input.contact_person_name ?? null,
        contact_person_phone: input.contact_person_phone ?? null,
        contact_person_email: input.contact_person_email ?? null,
        priority: input.priority || 'medium',
        status: input.status || (primaryAssignedTo ? 'assigned' : 'open'),
        assigned_to: primaryAssignedTo,
        sla_hours: input.sla_hours ?? 24,
        response_sla_hours: input.response_sla_hours ?? 4,
        asset_id: input.asset_id ?? null,
        amc_contract_id: input.amc_contract_id ?? null,
        source: input.source || 'web',
        due_date: input.due_date ?? null,
        ...(input.ticket_number ? { ticket_number: input.ticket_number } : {}),
        raised_by: user!.id,
        raised_by_type: role === 'client' ? 'client' : 'staff',
        tenant_id: tenantId!,
      };

      const { data, error } = await supabase
        .from('support_tickets')
        .insert(payload as any)
        .select()
        .single();
      if (error) throw error;

      // Populate support_ticket_assignees for multi-engineer tracking (non-blocking)
      if (assignedIds.length > 0 && data?.id) {
        const assigneeRows = assignedIds.map((uid) => ({
          ticket_id: data.id,
          user_id: uid,
          assigned_by: user?.id || null,
        }));
        try {
          await supabase.from('support_ticket_assignees').insert(assigneeRows as any);
        } catch (assignError) {
          console.warn('Failed to insert support_ticket_assignees:', assignError);
        }
      }

      // Fire single ITSM notification immediately and reliably on ticket creation
      fireItsmNotify({ event_key: assignedIds.length > 0 ? 'ticket.assigned' : 'ticket.created', ticket_id: (data as any)?.id, actor_user_id: user?.id }).catch(() => {});
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      qc.invalidateQueries({ queryKey: ['support_ticket_assignees-all'] });
      toast({ title: 'Ticket created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useUpdateTicket = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Ticket> & { id: string }) => {
      const patch: Record<string, unknown> = { ...updates };
      if (updates.status === 'resolved' && !updates.resolved_at) {
        patch.resolved_at = new Date().toISOString();
        patch.resolved_by = user?.id;
      }
      const { data: prev } = await supabase
        .from('support_tickets')
        .select('status, assigned_to, raised_by, subject, ticket_number, tenant_id, priority, client_id, contact_person_email')
        .eq('id', id)
        .maybeSingle();
      // Auto-advance status to "assigned" when an engineer is assigned and current status is open/new
      if (
        Object.prototype.hasOwnProperty.call(updates, 'assigned_to') &&
        (updates as any).assigned_to &&
        !updates.status &&
        (prev?.status === 'open' || (prev as any)?.status === 'new')
      ) {
        patch.status = 'assigned';
      }
      const { data, error } = await supabase
        .from('support_tickets')
        .update(patch as any)
        .eq('id', id)
        .select()
        .maybeSingle();
      if (error) throw error;

      const p: any = prev || {};
      const hasAssignedToChanged = Object.prototype.hasOwnProperty.call(updates, 'assigned_to') &&
        (updates as any).assigned_to !== p.assigned_to;
      if (hasAssignedToChanged || ((patch as any).assigned_to && (patch as any).assigned_to !== p.assigned_to)) {
        const notifyResult = await fireItsmNotify({ event_key: 'ticket.assigned', ticket_id: id, actor_user_id: user?.id });
        if (notifyResult.noSmtp) {
          toast({
            title: '⚠️ Email not sent — SMTP not configured',
            description: 'Go to Settings → ITSM Email Sender and save Auth Account credentials.',
            variant: 'destructive',
          });
        } else if (notifyResult.error) {
          toast({
            title: '❌ Email delivery failed',
            description: (notifyResult.error || '').slice(0, 200),
            variant: 'destructive',
          });
        } else if (notifyResult.emailSent && notifyResult.toEmails?.length) {
          toast({
            title: '✅ Email sent',
            description: `From: ${notifyResult.fromEmail} → To: ${notifyResult.toEmails.join(', ')}`,
          });
        }
      }
      if (updates.status && updates.status !== p.status) {
        const map: Record<string, any> = {
          resolved: 'ticket.resolved', closed: 'ticket.closed',
          open: p.status === 'closed' || p.status === 'resolved' ? 'ticket.reopened' : 'ticket.status_changed',
        };
        fireItsmNotify({ event_key: (map[updates.status as string] || 'ticket.status_changed'), ticket_id: id, actor_user_id: user?.id });
      }
      return data;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      qc.invalidateQueries({ queryKey: ['itsm-ticket', vars.id] });
      toast({ title: 'Ticket updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useTicketComments = (ticketId: string | undefined) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();

  const list = useQuery({
    queryKey: ['itsm-ticket-comments', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_comments')
        .select('*')
        .eq('ticket_id', ticketId!)
        .order('created_at');
      if (error) throw error;
      return data as any[];
    },
    enabled: !!ticketId,
  });

  const add = useMutation({
    mutationFn: async ({ content, isInternal }: { content: string; isInternal?: boolean }) => {
      const { data, error } = await supabase
        .from('ticket_comments')
        .insert({
          ticket_id: ticketId!,
          author_id: user!.id,
          tenant_id: tenantId!,
          content,
          is_internal: !!isInternal,
        } as any)
        .select()
        .single();
      if (error) throw error;
      // Notify ticket assignee/raiser of the new comment
      const { data: t } = await supabase
        .from('support_tickets')
        .select('assigned_to, raised_by, subject, ticket_number, tenant_id, client_id, contact_person_email')
        .eq('id', ticketId!)
        .maybeSingle();
      if (t && !isInternal) {
        const clientEmail = await fetchClientEmail((t as any).client_id);
        notifyByRoles({
          roles: [],
          additionalUserIds: [(t as any).assigned_to, (t as any).raised_by].filter((u) => u && u !== user!.id),
          additionalEmails: [...ITSM_STATIC_CC, clientEmail, (t as any).contact_person_email],
          eventType: 'itsm_ticket_comment_added',
          title: `New comment on ${(t as any).ticket_number}`,
          message: content.slice(0, 140),
          module: 'itsm',
          entityId: ticketId,
          entityType: 'support_ticket',
          tenantId: (t as any).tenant_id,
        });
        // Determine if commenter is the client/requester or an engineer
        const isClientComment = (t as any).raised_by === user!.id || (t as any).raised_by_type === 'client';
        fireItsmNotify({
          event_key: isClientComment ? 'ticket.client_response' : 'ticket.engineer_update',
          ticket_id: ticketId,
          extra: { Summary: content.slice(0, 240) },
        });
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-ticket-comments', ticketId] });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { ...list, add };
};

export const useTicketAttachments = (ticketId: string | undefined) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();

  const list = useQuery({
    queryKey: ['itsm-ticket-attachments', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_attachments')
        .select('*')
        .eq('ticket_id', ticketId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!ticketId,
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const path = `${tenantId}/${ticketId}/${Date.now()}-${file.name}`;
      const up = await supabase.storage.from('ticket-attachments').upload(path, file, { upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.from('ticket_attachments').insert({
        ticket_id: ticketId!,
        tenant_id: tenantId!,
        uploaded_by: user!.id,
        file_name: file.name,
        file_path: path,
        file_size: file.size,
        mime_type: file.type,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-ticket-attachments', ticketId] });
      toast({ title: 'Attachment uploaded' });
    },
    onError: (e: Error) => toast({ title: 'Upload failed', description: e.message, variant: 'destructive' }),
  });

  return { ...list, upload };
};

export const useDeleteTickets = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!ids.length) throw new Error('No tickets selected');
      // Delete related records first (junction tables, comments, attachments)
      await supabase.from('support_ticket_assignees').delete().in('ticket_id', ids);
      await supabase.from('ticket_comments').delete().in('ticket_id', ids);
      await supabase.from('ticket_attachments').delete().in('ticket_id', ids);
      await supabase.from('ticket_assets').delete().in('ticket_id', ids);
      // Delete the tickets themselves
      const { error } = await supabase.from('support_tickets').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: (_d, ids) => {
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      toast({ title: 'Tickets Deleted', description: `${ids.length} ticket(s) permanently deleted.` });
    },
    onError: (e: Error) => toast({ title: 'Delete Failed', description: e.message, variant: 'destructive' }),
  });
};

export const useLinkedAssets = (ticketId: string | undefined) => {
  return useQuery({
    queryKey: ['itsm-ticket-assets', ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ticket_assets')
        .select('*, asset:assets(id, name, asset_tag, category, status)')
        .eq('ticket_id', ticketId!);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!ticketId,
  });
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: 'bg-blue-500/10 text-blue-700 border-blue-200',
  medium: 'bg-amber-500/10 text-amber-700 border-amber-200',
  high: 'bg-orange-500/10 text-orange-700 border-orange-200',
  critical: 'bg-red-500/10 text-red-700 border-red-200',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  open: 'bg-slate-500/10 text-slate-700 border-slate-200',
  assigned: 'bg-indigo-500/10 text-indigo-700 border-indigo-200',
  in_progress: 'bg-blue-500/10 text-blue-700 border-blue-200',
  waiting_customer: 'bg-purple-500/10 text-purple-700 border-purple-200',
  on_hold: 'bg-amber-500/10 text-amber-700 border-amber-200',
  resolved: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
  closed: 'bg-zinc-500/10 text-zinc-700 border-zinc-200',
};

