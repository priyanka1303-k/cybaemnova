import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Loader2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { notifyByRoles } from '@/lib/moduleNotifications';
import { fireItsmNotify } from '@/lib/itsmNotify';

interface Props {
  ticketId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Junction table name. Defaults to it_ticket_assignees (IT Operations). */
  table?: 'it_ticket_assignees' | 'support_ticket_assignees';
  /** Parent table name (for legacy assigned_to mirror). */
  parentTable?: 'it_tickets' | 'support_tickets';
}

export const AssignEngineersDialog = ({ ticketId, open, onOpenChange, table = 'it_ticket_assignees', parentTable = 'it_tickets' }: Props) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');

  const { data: engineers } = useQuery({
    queryKey: ['tenant-engineers', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('tenant_id', tenant!.id)
        .order('full_name');
      if (error) throw error;
      return (data || []).filter((p: any) =>
        p.full_name !== '[Deleted User]' &&
        !(p.email || '').endsWith('@removed.local')
      );
    },
    enabled: !!tenant?.id && open,
  });

  const { data: existing } = useQuery({
    queryKey: [table, ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(table as any)
        .select('user_id')
        .eq('ticket_id', ticketId!);
      if (error) throw error;
      return data || [];
    },
    enabled: !!ticketId && open,
  });

  useEffect(() => {
    if (existing) setSelected(new Set(existing.map((r: any) => r.user_id)));
  }, [existing]);

  const save = useMutation({
    mutationFn: async () => {
      if (!ticketId) return;
      const current = new Set((existing || []).map((r: any) => r.user_id));
      const toAdd = [...selected].filter((id) => !current.has(id));
      const toRemove = [...current].filter((id) => !selected.has(id));

      if (toRemove.length) {
        const { error } = await supabase
          .from(table as any)
          .delete()
          .eq('ticket_id', ticketId)
          .in('user_id', toRemove);
        if (error) throw error;
      }
      if (toAdd.length) {
        const { error } = await supabase
          .from(table as any)
          .insert(toAdd.map((uid) => ({ ticket_id: ticketId, user_id: uid, assigned_by: user?.id })));
        if (error) throw error;
      }
      const primary = [...selected][0] || null;
      // Fetch current status to decide whether to advance to "assigned"
      const { data: currentTicket } = await supabase
        .from(parentTable as any)
        .select('status')
        .eq('id', ticketId)
        .maybeSingle();
      const currentStatus = (currentTicket as any)?.status;
      const update: any = { assigned_to: primary, updated_at: new Date().toISOString() };
      if (primary && (currentStatus === 'open' || currentStatus === 'new' || !currentStatus)) {
        update.status = 'assigned';
      } else if (!primary && currentStatus === 'assigned') {
        update.status = 'open';
      }
      await supabase.from(parentTable as any).update(update).eq('id', ticketId);

      // Fetch ticket meta for notification
      const { data: t } = await supabase
        .from(parentTable as any)
        .select('subject, ticket_number, tenant_id, raised_by, client_id, contact_person_email')
        .eq('id', ticketId)
        .maybeSingle();
      if (t && toAdd.length) {
        let clientEmail: string | null = null;
        if ((t as any).client_id) {
          const { data: c } = await supabase.from('clients').select('email').eq('id', (t as any).client_id).maybeSingle();
          clientEmail = (c as any)?.email || null;
        }
        notifyByRoles({
          roles: [],
          additionalUserIds: [...toAdd, (t as any).raised_by],
          additionalEmails: ['support@cybaemtech.com', clientEmail, (t as any).contact_person_email],
          eventType: 'itsm_ticket_assigned',
          title: `Assigned to ticket ${(t as any).ticket_number}`,
          message: `You have been assigned to: ${(t as any).subject}`,
          module: 'itsm',
          entityId: ticketId,
          entityType: parentTable,
          tenantId: (t as any).tenant_id,
        });
        // Central ITSM dispatcher (templated, full matrix, in-app + email)
        if (parentTable === 'support_tickets') {
          fireItsmNotify({ event_key: 'ticket.assigned', ticket_id: ticketId });
        }
      }
    },
    onSuccess: () => {
      toast({ title: 'Assignees updated' });
      qc.invalidateQueries({ queryKey: [parentTable === 'it_tickets' ? 'it-tickets' : 'support-tickets'] });
      qc.invalidateQueries({ queryKey: ['itsm-ticket'] });
      qc.invalidateQueries({ queryKey: [table, ticketId] });
      qc.invalidateQueries({ queryKey: [`${table}-all`] });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const toggle = (id: string) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };

  const filtered = (engineers || []).filter((e: any) => {
    const q = search.toLowerCase();
    return !q || e.full_name?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Users className="w-4 h-4" /> Assign Engineers</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Input placeholder="Search engineers..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="text-xs text-muted-foreground">{selected.size} selected</div>
          <div className="max-h-72 overflow-y-auto border rounded divide-y">
            {filtered.length === 0 ? (
              <div className="p-3 text-xs text-muted-foreground text-center">No engineers found</div>
            ) : filtered.map((e: any) => (
              <label key={e.id} className="flex items-center gap-2 p-2 hover:bg-muted/50 cursor-pointer">
                <Checkbox checked={selected.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{e.full_name || 'Unnamed'}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{e.email}</p>
                </div>
                {selected.has(e.id) && <Badge variant="secondary" className="text-[9px]">assigned</Badge>}
              </label>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
