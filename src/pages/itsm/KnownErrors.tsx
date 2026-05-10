import React, { useState } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useKnownErrors, useSaveKnownError } from '@/hooks/useKnownErrors';
import { useItsmRole } from '@/hooks/useItsmRole';

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-orange-500/10 text-orange-700 border-orange-500/30',
  resolved: 'bg-green-500/10 text-green-700 border-green-500/30',
  retired: 'bg-muted text-muted-foreground',
};

const KnownErrors: React.FC = () => {
  const [search, setSearch] = useState('');
  const { data: items = [], isLoading } = useKnownErrors(search);
  const save = useSaveKnownError();
  const { isItManager } = useItsmRole();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  return (
    <ItsmPageShell title="Known Error Database" description="KEDB — symptoms, workarounds, and permanent fixes" icon={<BookOpen className="h-6 w-6 text-primary" />}>
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search KE# or symptoms…" className="pl-9" />
          </div>
          {isItManager && <Button onClick={() => { setEditing({ status: 'active' }); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Known Error</Button>}
        </div>
        <Table>
          <TableHeader><TableRow>
            <TableHead>KE #</TableHead><TableHead>Title</TableHead><TableHead>Category</TableHead>
            <TableHead>Status</TableHead><TableHead>Workaround</TableHead><TableHead>Published</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No known errors</TableCell></TableRow>
              : (items as any[]).map(k => (
                <TableRow key={k.id} className="cursor-pointer" onClick={() => isItManager && (setEditing(k), setOpen(true))}>
                  <TableCell className="font-mono text-xs">{k.ke_number}</TableCell>
                  <TableCell className="font-medium">{k.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{k.category || '—'}</TableCell>
                  <TableCell><Badge variant="outline" className={STATUS_COLORS[k.status]}>{k.status}</Badge></TableCell>
                  <TableCell className="text-xs max-w-xs truncate text-muted-foreground">{k.workaround || '—'}</TableCell>
                  <TableCell>{k.published_to_kb ? <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">KB</Badge> : '—'}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Known Error</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto">
            <div><Label>Title</Label><Input value={editing?.title ?? ''} onChange={e => setEditing({ ...editing, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Category</Label><Input value={editing?.category ?? ''} onChange={e => setEditing({ ...editing, category: e.target.value })} placeholder="e.g., network" /></div>
              <div><Label>Status</Label>
                <Select value={editing?.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['active','resolved','retired'].map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Symptoms</Label><Textarea rows={2} value={editing?.symptoms ?? ''} onChange={e => setEditing({ ...editing, symptoms: e.target.value })} /></div>
            <div><Label>Workaround</Label><Textarea rows={3} value={editing?.workaround ?? ''} onChange={e => setEditing({ ...editing, workaround: e.target.value })} /></div>
            <div><Label>Permanent Fix</Label><Textarea rows={2} value={editing?.permanent_fix ?? ''} onChange={e => setEditing({ ...editing, permanent_fix: e.target.value })} /></div>
            <div className="flex items-center gap-2">
              <Switch checked={!!editing?.published_to_kb} onCheckedChange={v => setEditing({ ...editing, published_to_kb: v })} />
              <Label>Publish to Knowledge Base (visible in customer portal)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(editing, { onSuccess: () => setOpen(false) })} disabled={!editing?.title || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default KnownErrors;
