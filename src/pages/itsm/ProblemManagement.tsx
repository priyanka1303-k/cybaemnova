import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertOctagon, Plus } from 'lucide-react';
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
import { AiAssistPanel } from '@/components/itsm/AiAssistPanel';

const ProblemManagement: React.FC = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { isItManager } = useItsmRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['problems', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('problem_records' as any).select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const save = useMutation({
    mutationFn: async (p: any) => {
      const body = { ...p, tenant_id: tenantId, created_by: p.created_by ?? user?.id };
      if (p.id) { const { error } = await supabase.from('problem_records' as any).update(body).eq('id', p.id); if (error) throw error; }
      else {
        if (!body.problem_number) body.problem_number = `PRB-${Date.now().toString(36).toUpperCase()}`;
        const { error } = await supabase.from('problem_records' as any).insert(body); if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['problems'] }); toast({ title: 'Saved' }); setOpen(false); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return (
    <ItsmPageShell title="Problem Management" description="Root cause analysis and known errors" icon={<AlertOctagon className="h-6 w-6 text-primary" />}>
      <Card className="p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold">All Problems</h3>
          {isItManager && <Button onClick={() => { setEditing({ status: 'open', priority: 'medium' }); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Problem</Button>}
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Title</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead><TableHead>Linked Tickets</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No problems recorded</TableCell></TableRow>
              : (items as any[]).map(p => (
                <TableRow key={p.id} className="cursor-pointer" onClick={() => isItManager && (setEditing(p), setOpen(true))}>
                  <TableCell className="font-mono text-xs">{p.problem_number}</TableCell>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{p.priority}</Badge></TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{p.status?.replace('_', ' ')}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{p.related_ticket_ids?.length ?? 0}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Problem</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto">
            <div><Label>Title</Label><Input value={editing?.title ?? ''} onChange={e => setEditing({ ...editing, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea rows={3} value={editing?.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Priority</Label>
                <Select value={editing?.priority} onValueChange={v => setEditing({ ...editing, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low', 'medium', 'high', 'critical'].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Status</Label>
                <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['open', 'investigating', 'known_error', 'resolved', 'closed'].map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Root Cause</Label><Textarea rows={2} value={editing?.root_cause ?? ''} onChange={e => setEditing({ ...editing, root_cause: e.target.value })} /></div>
            <div><Label>Workaround</Label><Textarea rows={2} value={editing?.workaround ?? ''} onChange={e => setEditing({ ...editing, workaround: e.target.value })} /></div>
            <div><Label>Resolution</Label><Textarea rows={2} value={editing?.resolution ?? ''} onChange={e => setEditing({ ...editing, resolution: e.target.value })} /></div>
            {editing?.status === 'known_error' && (
              <div className="rounded-md bg-primary/5 border border-primary/20 p-3 text-xs">
                {editing?.known_error_id
                  ? <>Linked to KEDB entry. Manage it in <a href="/itsm/known-errors" className="underline font-medium">Known Errors</a>.</>
                  : <>Saving with status <b>known_error</b> will automatically create a KEDB record.</>}
              </div>
            )}
            {editing?.title && (
              <AiAssistPanel
                subject={editing.title}
                description={editing.description || ''}
                context={`Priority:${editing.priority} Status:${editing.status} RootCause:${editing.root_cause || 'unknown'}`}
                modes={['rca', 'resolve', 'kb_suggest']}
                title="AI Problem Analyst"
              />
            )}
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

export default ProblemManagement;
