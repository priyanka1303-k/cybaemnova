import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GitBranch, Plus, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useItsmRole } from '@/hooks/useItsmRole';
import { ChangeApprovalPanel } from '@/components/itsm/ChangeApprovalPanel';
import { useReleases } from '@/hooks/useReleases';

const RISK_COLORS: Record<string, string> = {
  low: 'bg-green-500/10 text-green-600 border-green-500/20',
  medium: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  high: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  critical: 'bg-red-500/10 text-red-600 border-red-500/20',
};

const ReleasePicker: React.FC<{ value?: string; onChange: (v: string | null) => void }> = ({ value, onChange }) => {
  const { data: releases = [] } = useReleases();
  return (
    <div>
      <Label>Link to Release (optional)</Label>
      <Select value={value || 'none'} onValueChange={v => onChange(v === 'none' ? null : v)}>
        <SelectTrigger><SelectValue placeholder="Select a release…" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">— None —</SelectItem>
          {(releases as any[]).map(r => <SelectItem key={r.id} value={r.id}>{r.release_number} · {r.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
};

const ChangeRequests: React.FC = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { isItManager } = useItsmRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any>(null);
  const [open, setOpen] = useState(false);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['change-requests', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('change_requests' as any).select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const save = useMutation({
    mutationFn: async (cr: any) => {
      const body = { ...cr, tenant_id: tenantId, requested_by: cr.requested_by ?? user?.id };
      if (cr.id) {
        const { error } = await supabase.from('change_requests' as any).update(body).eq('id', cr.id); if (error) throw error;
      } else {
        if (!body.cr_number) body.cr_number = `CR-${Date.now().toString(36).toUpperCase()}`;
        const { error } = await supabase.from('change_requests' as any).insert(body); if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['change-requests'] }); toast({ title: 'Saved' }); setOpen(false); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const stats = {
    total: items.length,
    pending: (items as any[]).filter(i => i.status === 'pending_approval').length,
    approved: (items as any[]).filter(i => ['approved', 'scheduled'].includes(i.status)).length,
    completed: (items as any[]).filter(i => i.status === 'completed').length,
  };

  return (
    <ItsmPageShell title="Change Requests" description="Manage planned IT changes with approvals and rollback plans" icon={<GitBranch className="h-6 w-6 text-primary" />}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-sm text-muted-foreground">Total</div><div className="text-2xl font-bold">{stats.total}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Pending</div><div className="text-2xl font-bold">{stats.pending}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Approved</div><div className="text-2xl font-bold">{stats.approved}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Completed</div><div className="text-2xl font-bold">{stats.completed}</div></Card>
      </div>

      <Card className="p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold">All Changes</h3>
          {isItManager && <Button onClick={() => { setEditing({ change_type: 'standard', risk_level: 'low', status: 'draft' }); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Change</Button>}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>CR #</TableHead><TableHead>Title</TableHead><TableHead>Type</TableHead>
              <TableHead>Risk</TableHead><TableHead>Status</TableHead><TableHead>Scheduled</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No changes recorded</TableCell></TableRow>
              : (items as any[]).map(c => (
                <TableRow key={c.id} className="cursor-pointer" onClick={() => isItManager && (setEditing(c), setOpen(true))}>
                  <TableCell className="font-mono text-xs">{c.cr_number}</TableCell>
                  <TableCell className="font-medium">{c.title}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{c.change_type}</Badge></TableCell>
                  <TableCell><Badge variant="outline" className={RISK_COLORS[c.risk_level]}>{c.risk_level}</Badge></TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{c.status?.replace('_', ' ')}</Badge></TableCell>
                  <TableCell className="text-sm">{c.scheduled_start ? new Date(c.scheduled_start).toLocaleString() : '—'}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Change Request</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto">
            <div><Label>Title</Label><Input value={editing?.title ?? ''} onChange={e => setEditing({ ...editing, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea rows={3} value={editing?.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Type</Label>
                <Select value={editing?.change_type} onValueChange={v => setEditing({ ...editing, change_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="standard">Standard</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="emergency">Emergency</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label>Risk</Label>
                <Select value={editing?.risk_level} onValueChange={v => setEditing({ ...editing, risk_level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="critical">Critical</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label>Status</Label>
                <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['draft', 'pending_approval', 'approved', 'scheduled', 'in_progress', 'completed', 'rejected', 'rolled_back'].map(s =>
                      <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Scheduled Start</Label><Input type="datetime-local" value={editing?.scheduled_start?.slice(0, 16) ?? ''} onChange={e => setEditing({ ...editing, scheduled_start: e.target.value ? new Date(e.target.value).toISOString() : null })} /></div>
              <div><Label>Scheduled End</Label><Input type="datetime-local" value={editing?.scheduled_end?.slice(0, 16) ?? ''} onChange={e => setEditing({ ...editing, scheduled_end: e.target.value ? new Date(e.target.value).toISOString() : null })} /></div>
            </div>
            <div><Label>Impact</Label><Textarea rows={2} value={editing?.impact ?? ''} onChange={e => setEditing({ ...editing, impact: e.target.value })} /></div>
            <div><Label>Rollback Plan</Label><Textarea rows={2} value={editing?.rollback_plan ?? ''} onChange={e => setEditing({ ...editing, rollback_plan: e.target.value })} /></div>
            <ReleasePicker value={editing?.release_id} onChange={v => setEditing({ ...editing, release_id: v })} />
            {editing?.id && <ChangeApprovalPanel changeRequestId={editing.id} status={editing.status} />}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(editing)} disabled={!editing?.title || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default ChangeRequests;
