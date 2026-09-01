import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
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
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data);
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

      // Execute ticket update on parent table (support_tickets or it_tickets)
      const { error: updateErr } = await supabase
        .from(parentTable as any)
        .update(update)
        .eq('id', ticketId);
      if (updateErr) console.error('Failed to update ticket assigned_to:', updateErr);

      const { data: tRaw } = await supabase
        .from(parentTable as any)
        .select('subject, ticket_number, tenant_id, raised_by, client_id, contact_person_email')
        .eq('id', ticketId)
        .maybeSingle();
      const t = tRaw as any;


      if (t) {
        // Fire ITSM notification email and report status cleanly (single email dispatcher)
        const notifyResult = await fireItsmNotify({ event_key: 'ticket.assigned', ticket_id: ticketId, actor_user_id: user?.id });
        if (notifyResult.emailSent && notifyResult.toEmails?.length) {
          toast({
            title: '✅ Email sent to assignees',
            description: `From: ${notifyResult.fromEmail} → To: ${notifyResult.toEmails.join(', ')}`,
          });
        } else if (notifyResult.error) {
          toast({
            title: '⚠️ Email delivery warning',
            description: (notifyResult.error || '').slice(0, 200),
            variant: 'destructive',
          });
        }
      }
    },
    onSuccess: () => {
      toast({ title: 'Assignees updated' });
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      qc.invalidateQueries({ queryKey: ['itsm-ticket', ticketId] });
      qc.invalidateQueries({ queryKey: ['itsm-ticket'] });
      qc.invalidateQueries({ queryKey: [parentTable === 'it_tickets' ? 'it-tickets' : 'support-tickets'] });
      qc.invalidateQueries({ queryKey: [table, ticketId] });
      qc.invalidateQueries({ queryKey: [`${table}-all`, ticketId] });
      qc.invalidateQueries({ queryKey: [`${table}-all`] });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: 'Error saving assignees', description: e.message, variant: 'destructive' }),
  });

  const toggle = (id: string) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };

  const filtered = (engineers || [])
    .filter((e: any) => {
      const q = search.toLowerCase();
      return !q || e.full_name?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q);
    })
    .sort((a: any, b: any) => {
      if (user?.id) {
        if (a.id === user.id) return -1;
        if (b.id === user.id) return 1;
      }
      return 0;
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2"><Users className="w-4 h-4" /> Assign Engineers</DialogTitle>
            {user?.id && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-primary hover:text-primary/90 font-medium"
                onClick={() => {
                  const n = new Set(selected);
                  n.add(user.id);
                  setSelected(n);
                }}
              >
                + Assign to self
              </Button>
            )}
          </div>
          <DialogDescription className="sr-only">Select engineers to assign to this support ticket.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Input placeholder="Search engineers..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="text-xs text-muted-foreground">{selected.size} selected</div>
          <div className="max-h-72 overflow-y-auto border rounded divide-y">
            {filtered.length === 0 ? (
              <div className="p-3 text-xs text-muted-foreground text-center">No engineers found</div>
            ) : filtered.map((e: any) => {
              const isSelf = e.id === user?.id;
              return (
                <label key={e.id} className={`flex items-center gap-2 p-2 hover:bg-muted/50 cursor-pointer ${isSelf ? 'bg-primary/5 font-medium' : ''}`}>
                  <Checkbox checked={selected.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">
                      {isSelf ? `⚡ ${e.full_name || 'Self'} (Assign to self)` : (e.full_name || 'Unnamed')}
                    </p>
                    {e.email && !e.email.endsWith('.local') && (
                      <p className="text-[10px] text-muted-foreground truncate">{e.email}</p>
                    )}
                  </div>
                  {selected.has(e.id) && <Badge variant="secondary" className="text-[9px]">assigned</Badge>}
                </label>
              );
            })}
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
