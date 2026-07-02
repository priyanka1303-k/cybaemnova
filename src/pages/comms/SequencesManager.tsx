import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Pencil, Play, Pause, ListChecks, ArrowUp, ArrowDown, Loader2, RefreshCw } from 'lucide-react';

interface Step {
  id: string;
  type: 'email' | 'linkedin' | 'call' | 'wait' | 'sms';
  subject?: string;
  body?: string;
  wait_days?: number;
}

const emptyStep = (): Step => ({ id: crypto.randomUUID(), type: 'email', subject: '', body: '', wait_days: 2 });

export default function SequencesManager({ title = 'Cold Outreach Sequences', subtitle = 'Multi-step outbound with reply detection & auto-pause' }: { title?: string; subtitle?: string }) {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);

  const q = useQuery({
    queryKey: ['comms.sequences.full', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('ai_outreach_sequences').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false });
      return data || [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['comms.sequences.full', tenantId] });
  const rows = q.data || [];

  const toggle = async (r: any) => {
    const { error } = await supabase.from('ai_outreach_sequences').update({ is_active: !r.is_active }).eq('id', r.id);
    if (error) { toast({ title: 'Failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: r.is_active ? 'Sequence paused' : 'Sequence activated' });
    refresh();
  };
  const remove = async () => {
    if (!deleteRow) return;
    const { error } = await supabase.from('ai_outreach_sequences').delete().eq('id', deleteRow.id);
    if (error) { toast({ title: 'Delete failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Sequence removed' });
    setDeleteRow(null);
    refresh();
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={refresh}><RefreshCw className="h-3.5 w-3.5 mr-1.5" />Refresh</Button>
            <Button size="sm" onClick={() => setEditing({})}><Plus className="h-3.5 w-3.5 mr-1.5" />New Sequence</Button>
          </div>
        }
      />
      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-3 py-2">Name</th>
              <th className="text-left px-3 py-2">Type</th>
              <th className="text-left px-3 py-2">Steps</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="text-left px-3 py-2">Updated</th>
              <th className="text-right px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            {!q.isLoading && rows.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                No sequences yet. Build a multi-step outreach cadence to start prospecting at scale.
              </td></tr>
            )}
            {rows.map((r: any) => {
              const steps = Array.isArray(r.steps) ? r.steps : (r.steps ? Object.values(r.steps) : []);
              return (
                <tr key={r.id} className="border-t hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium">{r.sequence_name}</td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">{r.sequence_type || 'email'}</td>
                  <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{steps.length} steps</Badge></td>
                  <td className="px-3 py-2"><Badge variant={r.is_active ? 'default' : 'outline'} className="text-[10px]">{r.is_active ? 'Active' : 'Paused'}</Badge></td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">{new Date(r.updated_at || r.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => toggle(r)}>
                        {r.is_active ? <><Pause className="h-3.5 w-3.5 mr-1" />Pause</> : <><Play className="h-3.5 w-3.5 mr-1" />Start</>}
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={() => setDeleteRow(r)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && <SequenceDialog row={editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      <AlertDialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete sequence?</AlertDialogTitle>
            <AlertDialogDescription>"{deleteRow?.sequence_name}" and its steps will be permanently removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SequenceDialog({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const isEdit = !!row?.id;
  const [name, setName] = useState(row?.sequence_name || '');
  const [type, setType] = useState(row?.sequence_type || 'email');
  const [desc, setDesc] = useState(row?.description || '');
  const initialSteps: Step[] = Array.isArray(row?.steps) && row.steps.length ? row.steps as any : [emptyStep()];
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [saving, setSaving] = useState(false);

  const updateStep = (i: number, patch: Partial<Step>) => setSteps(s => s.map((x, idx) => idx === i ? { ...x, ...patch } : x));
  const moveStep = (i: number, dir: -1 | 1) => setSteps(s => {
    const next = [...s];
    const j = i + dir;
    if (j < 0 || j >= next.length) return next;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  const removeStep = (i: number) => setSteps(s => s.filter((_, idx) => idx !== i));

  const save = async () => {
    if (!tenant?.id) return;
    if (!name.trim()) { toast({ title: 'Name required', variant: 'destructive' }); return; }
    setSaving(true);
    const payload: any = {
      tenant_id: tenant.id,
      sequence_name: name,
      sequence_type: type,
      description: desc || null,
      steps: steps as any,
      created_by: user?.id ?? null,
    };
    const { error } = isEdit
      ? await supabase.from('ai_outreach_sequences').update(payload).eq('id', row.id)
      : await supabase.from('ai_outreach_sequences').insert(payload);
    setSaving(false);
    if (error) { toast({ title: 'Save failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: isEdit ? 'Sequence updated' : 'Sequence created' });
    onSaved();
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ListChecks className="h-4 w-4" />{isEdit ? 'Edit Sequence' : 'New Sequence'}</DialogTitle>
          <DialogDescription>Chain emails, LinkedIn touches, calls and waits. Sequences auto-pause on reply or bounce.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Sequence Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Q1 Enterprise Outbound" />
          </div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email Only</SelectItem>
                <SelectItem value="multichannel">Multichannel</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Short internal note" />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase text-muted-foreground">Steps</div>
            <Button size="sm" variant="outline" onClick={() => setSteps(s => [...s, emptyStep()])}><Plus className="h-3.5 w-3.5 mr-1" />Add Step</Button>
          </div>
          {steps.map((s, i) => (
            <div key={s.id} className="rounded-md border p-3 space-y-2 bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold">Step {i + 1}</div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" className="h-6 px-1.5" onClick={() => moveStep(i, -1)}><ArrowUp className="h-3 w-3" /></Button>
                  <Button size="sm" variant="ghost" className="h-6 px-1.5" onClick={() => moveStep(i, 1)}><ArrowDown className="h-3 w-3" /></Button>
                  <Button size="sm" variant="ghost" className="h-6 px-1.5 text-destructive" onClick={() => removeStep(i)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px]">Type</Label>
                  <Select value={s.type} onValueChange={(v: any) => updateStep(i, { type: v })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="wait">Wait</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px]">Wait after step (days)</Label>
                  <Input type="number" className="h-8" value={s.wait_days ?? 0} onChange={e => updateStep(i, { wait_days: parseInt(e.target.value) || 0 })} />
                </div>
                {s.type === 'email' && (
                  <div className="col-span-2">
                    <Label className="text-[11px]">Subject</Label>
                    <Input className="h-8" value={s.subject || ''} onChange={e => updateStep(i, { subject: e.target.value })} placeholder="Quick question about {{company}}" />
                  </div>
                )}
                {s.type !== 'wait' && (
                  <div className="col-span-2">
                    <Label className="text-[11px]">Body</Label>
                    <Textarea rows={3} value={s.body || ''} onChange={e => updateStep(i, { body: e.target.value })} placeholder="Hi {{first_name}}, ..." />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Create Sequence'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
