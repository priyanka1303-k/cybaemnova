import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Lock, Loader2 } from 'lucide-react';
import { TICKET_PRIORITIES, PRIORITY_LABEL } from '@/hooks/useItsmTickets';

interface Props {
  ticket: any;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export const EditTicketDialog: React.FC<Props> = ({ ticket, open, onOpenChange }) => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    subject: ticket.subject || '',
    description: ticket.description || '',
    priority: ticket.priority,
    end_user_id: ticket.end_user_id || '',
    company_admin_user_id: ticket.company_admin_user_id || '',
    is_locked: !!ticket.is_locked,
    locked_reason: ticket.locked_reason || '',
  });

  useEffect(() => {
    if (open) {
      setForm({
        subject: ticket.subject || '',
        description: ticket.description || '',
        priority: ticket.priority,
        end_user_id: ticket.end_user_id || '',
        company_admin_user_id: ticket.company_admin_user_id || '',
        is_locked: !!ticket.is_locked,
        locked_reason: ticket.locked_reason || '',
      });
    }
  }, [open, ticket]);

  // Portal users in this ticket's company
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['portal-company-members-for-ticket', ticket.company_id],
    enabled: open && !!ticket.company_id,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('portal_company_members')
        .select('portal_user_id, member_role, status')
        .eq('company_id', ticket.company_id)
        .eq('status', 'active');
      if (error) throw error;
      const ids = Array.from(new Set((rows || []).map((r: any) => r.portal_user_id).filter(Boolean)));
      if (!ids.length) return [];
      const { data: users } = await supabase
        .from('portal_users')
        .select('id, full_name, email, role, is_active')
        .in('id', ids);
      const userMap = Object.fromEntries((users || []).map((u: any) => [u.id, u]));
      return (rows || [])
        .map((r: any) => ({ ...r, user: userMap[r.portal_user_id] }))
        .filter((r: any) => r.user?.is_active !== false);
    },
  });

  const admins = members.filter((m: any) => m.member_role === 'company_admin' || m.user?.role === 'company_admin');
  const endUsers = members; // any active member can be end-user

  const save = useMutation({
    mutationFn: async () => {
      const updates: Record<string, any> = {
        subject: form.subject.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        end_user_id: form.end_user_id || null,
        company_admin_user_id: form.company_admin_user_id || null,
        is_locked: form.is_locked,
        locked_reason: form.is_locked ? (form.locked_reason || null) : null,
      };
      const lockChanged = !!form.is_locked !== !!ticket.is_locked;
      if (form.is_locked && !ticket.is_locked) {
        updates.locked_at = new Date().toISOString();
        updates.locked_by = user?.id;
      } else if (!form.is_locked && ticket.is_locked) {
        updates.locked_at = null;
        updates.locked_by = null;
      }
      const { error } = await supabase.from('support_tickets').update(updates).eq('id', ticket.id);
      if (error) throw error;

      // Log lock/unlock action as an internal comment for ticket history
      if (lockChanged) {
        const action = form.is_locked ? '🔒 Ticket locked for end user' : '🔓 Ticket unlocked for end user';
        const reason = form.is_locked && form.locked_reason ? ` — Reason: ${form.locked_reason}` : '';
        await supabase.from('ticket_comments').insert({
          ticket_id: ticket.id,
          author_id: user?.id,
          content: `${action}${reason}`,
          is_internal: true,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-ticket', ticket.id] });
      qc.invalidateQueries({ queryKey: ['itsm-tickets'] });
      qc.invalidateQueries({ queryKey: ['ticket-comments', ticket.id] });
      toast({ title: 'Ticket updated' });
      onOpenChange(false);
    },
    onError: (e: any) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Ticket · {ticket.ticket_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TICKET_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!ticket.company_id ? (
            <div className="rounded border bg-amber-50 text-amber-800 p-3 text-xs">
              No company linked to this ticket — assign a company first to pick end user / admin.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>End User (Client)</Label>
                <Select
                  value={form.end_user_id || '__none__'}
                  onValueChange={(v) => setForm({ ...form, end_user_id: v === '__none__' ? '' : v })}
                  disabled={membersLoading}
                >
                  <SelectTrigger><SelectValue placeholder={membersLoading ? 'Loading…' : 'Select end user'} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— None —</SelectItem>
                    {endUsers.map((m: any) => (
                      <SelectItem key={m.portal_user_id} value={m.portal_user_id}>
                        {m.user?.full_name || m.user?.email} {m.user?.role === 'company_admin' && '(admin)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Company Admin</Label>
                <Select
                  value={form.company_admin_user_id || '__none__'}
                  onValueChange={(v) => setForm({ ...form, company_admin_user_id: v === '__none__' ? '' : v })}
                  disabled={membersLoading}
                >
                  <SelectTrigger><SelectValue placeholder={membersLoading ? 'Loading…' : 'Select admin'} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— None —</SelectItem>
                    {admins.length === 0 && <div className="px-2 py-1.5 text-xs text-muted-foreground">No company admins</div>}
                    {admins.map((m: any) => (
                      <SelectItem key={m.portal_user_id} value={m.portal_user_id}>
                        {m.user?.full_name || m.user?.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="rounded-lg border p-3 space-y-3 bg-muted/30">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" /> Lock ticket for end user</Label>
                <p className="text-xs text-muted-foreground">When locked, the client end user cannot edit or comment from the portal.</p>
              </div>
              <Switch checked={form.is_locked} onCheckedChange={(v) => setForm({ ...form, is_locked: v })} />
            </div>
            {form.is_locked && (
              <div className="space-y-1.5">
                <Label className="text-xs">Reason (shown to end user)</Label>
                <Input
                  placeholder="e.g. Under engineer investigation"
                  value={form.locked_reason}
                  onChange={(e) => setForm({ ...form, locked_reason: e.target.value })}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || !form.subject.trim()}>
            {save.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
