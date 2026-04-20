import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, Mail, Phone, User, Building2, Loader2, ShieldAlert } from 'lucide-react';
import { useAgreementFinancials, useTenantUsers, type EscalationContact } from '@/hooks/useAgreementFinancials';

interface Props { agreementId: string; }

const LEVEL_LABELS: Record<number, string> = {
  1: 'Level 1 — Primary Contact',
  2: 'Level 2 — Manager',
  3: 'Level 3 — Senior Authority',
  4: 'Level 4 — Executive',
  5: 'Level 5 — Board / Owner',
};

const LEVEL_COLORS: Record<number, string> = {
  1: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30',
  2: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30',
  3: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  4: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30',
  5: 'bg-destructive/10 text-destructive border-destructive/30',
};

export const EscalationMatrixPanel: React.FC<Props> = ({ agreementId }) => {
  const { escalation, upsertEscalation, deleteEscalation } = useAgreementFinancials(agreementId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<EscalationContact> | null>(null);

  const openNew = () => {
    const nextLevel = Math.min(5, (escalation[escalation.length - 1]?.level || 0) + 1);
    setEditing({
      level: nextLevel || 1,
      contact_type: 'internal',
      contact_name: '',
      role_title: '',
      email: '',
      phone: '',
      trigger_sla_breach: true,
      trigger_payment_delay: true,
      trigger_issue_unresolved: true,
      escalate_after_hours: 24,
      notify_email: true,
      notify_whatsapp: false,
    });
    setOpen(true);
  };

  const openEdit = (c: EscalationContact) => {
    setEditing(c);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!editing || !editing.contact_name?.trim()) return;
    await upsertEscalation.mutateAsync(editing);
    setOpen(false);
    setEditing(null);
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5" /> Escalation Matrix</h3>
          {escalation.length === 0 && <p className="text-[10px] text-muted-foreground mt-0.5">At least 1 level required for active agreements</p>}
        </div>
        <Button size="sm" variant="outline" onClick={openNew} className="h-7 text-xs" disabled={escalation.length >= 5}>
          <Plus className="h-3 w-3 mr-1" /> Add Level
        </Button>
      </div>

      {escalation.length === 0 ? (
        <div className="text-center text-xs text-muted-foreground py-6 border border-dashed rounded">
          No escalation contacts defined.
        </div>
      ) : (
        <div className="space-y-2">
          {escalation.map(c => (
            <div key={c.id} className={`rounded-lg border p-3 ${LEVEL_COLORS[c.level] || 'border-border'}`}>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[9px] font-bold">L{c.level}</Badge>
                    <span className="text-xs font-semibold truncate">{c.contact_name}</span>
                    {c.contact_type === 'external' && <Badge variant="outline" className="text-[9px]"><Building2 className="h-2.5 w-2.5 mr-0.5" />External</Badge>}
                  </div>
                  {c.role_title && <p className="text-[11px] text-muted-foreground mt-0.5">{c.role_title}</p>}
                </div>
                <div className="flex gap-0.5">
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => openEdit(c)}><Pencil className="h-3 w-3" /></Button>
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => deleteEscalation.mutate(c.id)}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
                {c.email && <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" />{c.email}</span>}
                {c.phone && <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" />{c.phone}</span>}
                <span>· Escalate after {c.escalate_after_hours}h</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {c.trigger_sla_breach && <Badge variant="secondary" className="text-[9px] h-4">SLA</Badge>}
                {c.trigger_payment_delay && <Badge variant="secondary" className="text-[9px] h-4">Payment</Badge>}
                {c.trigger_issue_unresolved && <Badge variant="secondary" className="text-[9px] h-4">Issue</Badge>}
              </div>
            </div>
          ))}
        </div>
      )}

      <EscalationDialog
        open={open}
        onOpenChange={setOpen}
        editing={editing}
        setEditing={setEditing}
        onSave={handleSave}
        saving={upsertEscalation.isPending}
        existingLevels={escalation.filter(e => e.id !== editing?.id).map(e => e.level)}
      />
    </Card>
  );
};

const EscalationDialog: React.FC<{
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Partial<EscalationContact> | null;
  setEditing: (e: Partial<EscalationContact> | null) => void;
  onSave: () => void;
  saving: boolean;
  existingLevels: number[];
}> = ({ open, onOpenChange, editing, setEditing, onSave, saving, existingLevels }) => {
  const { data: users = [] } = useTenantUsers();

  if (!editing) return null;
  const set = (patch: Partial<EscalationContact>) => setEditing({ ...editing, ...patch });

  const handlePickUser = (uid: string) => {
    const u = users.find((x: any) => x.id === uid);
    if (u) {
      set({
        user_id: uid,
        contact_name: u.full_name || '',
        email: u.email || '',
        phone: u.phone || '',
        role_title: u.designation || editing.role_title || '',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing.id ? 'Edit Escalation Contact' : 'Add Escalation Contact'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Level *</Label>
              <Select value={String(editing.level || 1)} onValueChange={(v) => set({ level: Number(v) })}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1,2,3,4,5].map(n => (
                    <SelectItem key={n} value={String(n)} disabled={existingLevels.includes(n)}>
                      {LEVEL_LABELS[n]}{existingLevels.includes(n) ? ' (taken)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Contact Type</Label>
              <Select value={editing.contact_type || 'internal'} onValueChange={(v) => set({ contact_type: v as any, user_id: v === 'external' ? null : editing.user_id })}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal"><User className="h-3 w-3 inline mr-1" /> Internal User</SelectItem>
                  <SelectItem value="external"><Building2 className="h-3 w-3 inline mr-1" /> External (Counterparty)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {editing.contact_type === 'internal' && (
            <div>
              <Label className="text-xs">Select User from your team</Label>
              <Select value={editing.user_id || ''} onValueChange={handlePickUser}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Choose user…" /></SelectTrigger>
                <SelectContent>
                  {users.map((u: any) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.full_name || u.email} {u.designation && <span className="text-muted-foreground">— {u.designation}</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs">Contact Name *</Label>
            <Input value={editing.contact_name || ''} onChange={(e) => set({ contact_name: e.target.value })} className="h-9 text-sm" />
          </div>
          <div>
            <Label className="text-xs">Role / Designation</Label>
            <Input value={editing.role_title || ''} onChange={(e) => set({ role_title: e.target.value })} className="h-9 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Email</Label>
              <Input type="email" value={editing.email || ''} onChange={(e) => set({ email: e.target.value })} className="h-9 text-sm" />
            </div>
            <div>
              <Label className="text-xs">Phone</Label>
              <Input value={editing.phone || ''} onChange={(e) => set({ phone: e.target.value })} className="h-9 text-sm" />
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <Label className="text-xs font-semibold">Escalation Triggers</Label>
            <div className="grid grid-cols-1 gap-2 mt-2">
              <label className="flex items-center justify-between text-xs">SLA breach
                <Switch checked={!!editing.trigger_sla_breach} onCheckedChange={(v) => set({ trigger_sla_breach: v })} />
              </label>
              <label className="flex items-center justify-between text-xs">Payment delay
                <Switch checked={!!editing.trigger_payment_delay} onCheckedChange={(v) => set({ trigger_payment_delay: v })} />
              </label>
              <label className="flex items-center justify-between text-xs">Issue unresolved
                <Switch checked={!!editing.trigger_issue_unresolved} onCheckedChange={(v) => set({ trigger_issue_unresolved: v })} />
              </label>
            </div>
          </div>

          <div>
            <Label className="text-xs">Time-based escalation: Trigger after (hours)</Label>
            <Input type="number" min={1} value={editing.escalate_after_hours || 24} onChange={(e) => set({ escalate_after_hours: Number(e.target.value) })} className="h-9 text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
            <label className="flex items-center justify-between text-xs">Notify Email
              <Switch checked={!!editing.notify_email} onCheckedChange={(v) => set({ notify_email: v })} />
            </label>
            <label className="flex items-center justify-between text-xs">WhatsApp
              <Switch checked={!!editing.notify_whatsapp} onCheckedChange={(v) => set({ notify_whatsapp: v })} />
            </label>
          </div>

          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea value={editing.notes || ''} onChange={(e) => set({ notes: e.target.value })} rows={2} className="text-sm" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSave} disabled={saving || !editing.contact_name?.trim()}>
            {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
