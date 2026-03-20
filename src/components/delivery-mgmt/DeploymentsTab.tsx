import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useDeployments } from '@/hooks/useDeployments';
import { Plus, Rocket, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';

const ENVS = ['development', 'staging', 'production'];
const DEP_STATUSES = ['planned', 'in_progress', 'completed', 'rolled_back', 'failed'];

const statusIcon = (s: string) => {
  if (s === 'completed') return '✅';
  if (s === 'failed') return '❌';
  if (s === 'rolled_back') return '⏪';
  if (s === 'in_progress') return '🔄';
  return '📋';
};

const DeploymentsTab: React.FC = () => {
  const { deployments, createDeployment, updateDeployment } = useDeployments();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ version: '', environment: 'production', deploy_notes: '', changelog: '' });

  const handleCreate = () => {
    createDeployment.mutate({
      ...form,
      deployed_at: new Date().toISOString(),
      status: 'in_progress',
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ version: '', environment: 'production', deploy_notes: '', changelog: '' });
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Deployments</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />New Deployment</Button>
      </div>

      <div className="space-y-2">
        {deployments.map(dep => (
          <Card key={dep.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm">{statusIcon(dep.status)}</span>
                  <span className="font-mono text-sm font-bold">{dep.version}</span>
                  <Badge variant="outline" className="text-[10px]">{dep.environment}</Badge>
                  <Badge variant={dep.status === 'completed' ? 'default' : dep.status === 'failed' ? 'destructive' : 'secondary'} className="text-[10px]">{dep.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {dep.deployer_name || 'Unknown'} · {dep.project_name || 'No project'}
                  {dep.deployed_at && ` · ${format(new Date(dep.deployed_at), 'MMM dd, HH:mm')}`}
                </p>
                {dep.deploy_notes && <p className="text-xs text-muted-foreground mt-1">{dep.deploy_notes}</p>}
              </div>
              <div className="flex gap-1">
                {dep.status === 'in_progress' && (
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateDeployment.mutate({ id: dep.id, status: 'completed' })}>
                    <Rocket className="h-3 w-3 mr-1" />Complete
                  </Button>
                )}
                {dep.status === 'completed' && (
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => updateDeployment.mutate({ id: dep.id, status: 'rolled_back', rollback_at: new Date().toISOString() } as any)}>
                    <RotateCcw className="h-3 w-3 mr-1" />Rollback
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {deployments.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No deployments recorded</p>}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Deployment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Version</Label><Input placeholder="v1.2.0" value={form.version} onChange={e => setForm(f => ({ ...f, version: e.target.value }))} /></div>
            <div>
              <Label>Environment</Label>
              <Select value={form.environment} onValueChange={v => setForm(f => ({ ...f, environment: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ENVS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Deploy Notes</Label><Textarea value={form.deploy_notes} onChange={e => setForm(f => ({ ...f, deploy_notes: e.target.value }))} /></div>
            <div><Label>Changelog</Label><Textarea value={form.changelog} onChange={e => setForm(f => ({ ...f, changelog: e.target.value }))} placeholder="What changed..." /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate} disabled={!form.version}>Deploy</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DeploymentsTab;
