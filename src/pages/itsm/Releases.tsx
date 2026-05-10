import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Rocket, Plus, ExternalLink } from 'lucide-react';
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
import { useReleases, useSaveRelease } from '@/hooks/useReleases';
import { useItsmRole } from '@/hooks/useItsmRole';

const STATUS_COLORS: Record<string, string> = {
  planning: 'bg-muted text-muted-foreground',
  approved: 'bg-blue-500/10 text-blue-700 border-blue-500/30',
  in_development: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30',
  testing: 'bg-yellow-500/10 text-yellow-700 border-yellow-500/30',
  ready: 'bg-cyan-500/10 text-cyan-700 border-cyan-500/30',
  deploying: 'bg-purple-500/10 text-purple-700 border-purple-500/30',
  deployed: 'bg-green-500/10 text-green-700 border-green-500/30',
  rolled_back: 'bg-red-500/10 text-red-700 border-red-500/30',
  cancelled: 'bg-muted text-muted-foreground',
};

const Releases: React.FC = () => {
  const { data: items = [], isLoading } = useReleases();
  const save = useSaveRelease();
  const { isItManager } = useItsmRole();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  return (
    <ItsmPageShell title="Release Management" description="Bundle changes into deployable releases" icon={<Rocket className="h-6 w-6 text-primary" />}>
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">All Releases</h3>
          {isItManager && <Button onClick={() => { setEditing({ release_type: 'minor', status: 'planning' }); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Release</Button>}
        </div>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Release #</TableHead><TableHead>Name</TableHead><TableHead>Type</TableHead>
            <TableHead>Status</TableHead><TableHead>Scheduled</TableHead><TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No releases yet</TableCell></TableRow>
              : (items as any[]).map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.release_number}</TableCell>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{r.release_type}</Badge></TableCell>
                  <TableCell><Badge variant="outline" className={STATUS_COLORS[r.status]}>{r.status?.replace('_',' ')}</Badge></TableCell>
                  <TableCell className="text-sm">{r.scheduled_at ? new Date(r.scheduled_at).toLocaleString() : '—'}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm"><Link to={`/itsm/releases/${r.id}`}><ExternalLink className="h-4 w-4" /></Link></Button>
                    {isItManager && <Button variant="ghost" size="sm" onClick={() => { setEditing(r); setOpen(true); }}>Edit</Button>}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Release</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto">
            <div><Label>Name</Label><Input value={editing?.name ?? ''} onChange={e => setEditing({ ...editing, name: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea rows={2} value={editing?.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Type</Label>
                <Select value={editing?.release_type} onValueChange={v => setEditing({ ...editing, release_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['major','minor','patch','hotfix','emergency'].map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Status</Label>
                <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.keys(STATUS_COLORS).map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace('_',' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Scheduled At</Label><Input type="datetime-local" value={editing?.scheduled_at?.slice(0,16) ?? ''} onChange={e => setEditing({ ...editing, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></div>
            <div><Label>Release Notes</Label><Textarea rows={3} value={editing?.release_notes ?? ''} onChange={e => setEditing({ ...editing, release_notes: e.target.value })} /></div>
            <div><Label>Rollback Plan</Label><Textarea rows={2} value={editing?.rollback_plan ?? ''} onChange={e => setEditing({ ...editing, rollback_plan: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(editing, { onSuccess: () => setOpen(false) })} disabled={!editing?.name || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default Releases;
