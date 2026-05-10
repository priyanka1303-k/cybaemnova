import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Rocket, Plus } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRelease, useReleaseChanges, useReleaseDeployments, useLogDeployment } from '@/hooks/useReleases';
import { useItsmRole } from '@/hooks/useItsmRole';

const ReleaseDetail: React.FC = () => {
  const { id = '' } = useParams();
  const { data: release } = useRelease(id);
  const { data: changes = [] } = useReleaseChanges(id);
  const { data: deployments = [] } = useReleaseDeployments(id);
  const logDep = useLogDeployment(id);
  const { isItManager } = useItsmRole();
  const [open, setOpen] = useState(false);
  const [dep, setDep] = useState<any>({ environment: 'production', status: 'success' });

  const r: any = release;
  if (!r) return <ItsmPageShell title="Release" icon={<Rocket className="h-6 w-6 text-primary" />}><Card className="p-6 text-muted-foreground">Loading…</Card></ItsmPageShell>;

  return (
    <ItsmPageShell title={`${r.release_number} · ${r.name}`} description={r.description} icon={<Rocket className="h-6 w-6 text-primary" />}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-muted-foreground">Type</div><div className="text-lg font-semibold capitalize">{r.release_type}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Status</div><div className="text-lg font-semibold capitalize">{r.status?.replace('_',' ')}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Scheduled</div><div className="text-sm">{r.scheduled_at ? new Date(r.scheduled_at).toLocaleString() : '—'}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Deployed</div><div className="text-sm">{r.deployed_at ? new Date(r.deployed_at).toLocaleString() : '—'}</div></Card>
      </div>

      <Tabs defaultValue="changes">
        <TabsList>
          <TabsTrigger value="changes">Linked Changes ({changes.length})</TabsTrigger>
          <TabsTrigger value="deployments">Deployments ({deployments.length})</TabsTrigger>
          <TabsTrigger value="notes">Notes & Rollback</TabsTrigger>
        </TabsList>
        <TabsContent value="changes">
          <Card className="p-4">
            <Table>
              <TableHeader><TableRow><TableHead>CR #</TableHead><TableHead>Title</TableHead><TableHead>Risk</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {changes.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No changes linked. Open a CR and set its release.</TableCell></TableRow>
                  : (changes as any[]).map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">{c.cr_number}</TableCell>
                      <TableCell>{c.title}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{c.risk_level}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{c.status?.replace('_',' ')}</Badge></TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
        <TabsContent value="deployments">
          <Card className="p-4">
            <div className="flex justify-end mb-3">
              {isItManager && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />Log Deployment</Button>}
            </div>
            <Table>
              <TableHeader><TableRow><TableHead>Environment</TableHead><TableHead>Status</TableHead><TableHead>Started</TableHead><TableHead>Completed</TableHead><TableHead>Notes</TableHead></TableRow></TableHeader>
              <TableBody>
                {deployments.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No deployments logged</TableCell></TableRow>
                  : (deployments as any[]).map(d => (
                    <TableRow key={d.id}>
                      <TableCell className="capitalize">{d.environment}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{d.status}</Badge></TableCell>
                      <TableCell className="text-sm">{d.started_at ? new Date(d.started_at).toLocaleString() : '—'}</TableCell>
                      <TableCell className="text-sm">{d.completed_at ? new Date(d.completed_at).toLocaleString() : '—'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{d.notes || '—'}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
        <TabsContent value="notes">
          <Card className="p-4 space-y-4">
            <div><div className="text-xs font-medium text-muted-foreground mb-1">RELEASE NOTES</div><div className="whitespace-pre-wrap text-sm">{r.release_notes || '—'}</div></div>
            <div><div className="text-xs font-medium text-muted-foreground mb-1">ROLLBACK PLAN</div><div className="whitespace-pre-wrap text-sm">{r.rollback_plan || '—'}</div></div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log Deployment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Environment</Label>
              <Select value={dep.environment} onValueChange={v => setDep({ ...dep, environment: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{['development','staging','production','dr'].map(e => <SelectItem key={e} value={e} className="capitalize">{e}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Status</Label>
              <Select value={dep.status} onValueChange={v => setDep({ ...dep, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{['pending','running','success','failed','rolled_back'].map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace('_',' ')}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea rows={3} value={dep.notes ?? ''} onChange={e => setDep({ ...dep, notes: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => logDep.mutate({ ...dep, completed_at: ['success','failed','rolled_back'].includes(dep.status) ? new Date().toISOString() : null }, { onSuccess: () => setOpen(false) })}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default ReleaseDetail;
