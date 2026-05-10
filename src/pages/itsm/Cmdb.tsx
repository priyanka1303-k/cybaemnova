import React, { useMemo, useState } from 'react';
import { Server, Plus, Database, Cloud, Network, Monitor, Box, Activity } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCmdbItems, useCiHealth, useSaveCi, type ConfigurationItem } from '@/hooks/useCmdb';
import { useItsmRole } from '@/hooks/useItsmRole';
import { Link } from 'react-router-dom';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  server: <Server className="h-4 w-4" />,
  database: <Database className="h-4 w-4" />,
  cloud_resource: <Cloud className="h-4 w-4" />,
  saas_service: <Cloud className="h-4 w-4" />,
  router: <Network className="h-4 w-4" />,
  switch: <Network className="h-4 w-4" />,
  firewall: <Network className="h-4 w-4" />,
  endpoint: <Monitor className="h-4 w-4" />,
  virtual_machine: <Box className="h-4 w-4" />,
  application: <Activity className="h-4 w-4" />,
  other: <Box className="h-4 w-4" />,
};

const CRIT_TONE: Record<string, string> = {
  critical: 'bg-destructive/15 text-destructive',
  high: 'bg-orange-500/15 text-orange-600',
  medium: 'bg-yellow-500/15 text-yellow-700',
  low: 'bg-muted text-muted-foreground',
};

const HEALTH_TONE: Record<string, string> = {
  healthy: 'bg-emerald-500/15 text-emerald-600',
  degraded: 'bg-yellow-500/15 text-yellow-700',
  down: 'bg-destructive/15 text-destructive',
  unknown: 'bg-muted text-muted-foreground',
};

const Cmdb: React.FC = () => {
  const { data: items = [], isLoading } = useCmdbItems();
  const { data: health = [] } = useCiHealth();
  const { isItManager } = useItsmRole();
  const save = useSaveCi();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<ConfigurationItem>>({
    ci_type: 'server', environment: 'production', criticality: 'medium', lifecycle_status: 'in_service',
  });

  const healthMap = useMemo(() => Object.fromEntries(health.map(h => [h.ci_id, h])), [health]);

  const filtered = useMemo(() => items.filter(i => {
    if (filterType !== 'all' && i.ci_type !== filterType) return false;
    if (search && !`${i.name} ${i.hostname ?? ''} ${i.ip_address ?? ''}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [items, filterType, search]);

  const stats = useMemo(() => ({
    total: items.length,
    critical: items.filter(i => i.criticality === 'critical').length,
    healthy: health.filter(h => h.status === 'healthy').length,
    down: health.filter(h => h.status === 'down').length,
  }), [items, health]);

  const handleSave = async () => {
    if (!draft.name) return;
    await save.mutateAsync(draft);
    setOpen(false);
    setDraft({ ci_type: 'server', environment: 'production', criticality: 'medium', lifecycle_status: 'in_service' });
  };

  return (
    <ItsmPageShell
      title="CMDB"
      description="Configuration items, dependencies and health"
      icon={<Server className="h-6 w-6 text-primary" />}
      actions={isItManager ? (
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1.5" /> Add CI</Button>
      ) : undefined}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total CIs', value: stats.total, tone: 'bg-primary/10 text-primary' },
          { label: 'Critical', value: stats.critical, tone: 'bg-destructive/15 text-destructive' },
          { label: 'Healthy', value: stats.healthy, tone: 'bg-emerald-500/15 text-emerald-600' },
          { label: 'Down', value: stats.down, tone: 'bg-orange-500/15 text-orange-600' },
        ].map(k => (
          <Card key={k.label} className="p-4">
            <div className="text-sm text-muted-foreground">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 inline-flex px-2 rounded ${k.tone}`}>{k.value}</div>
          </Card>
        ))}
      </div>

      <Card className="p-3 mt-4 flex flex-wrap gap-2 items-center">
        <Input placeholder="Search by name, hostname, IP" value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {Object.keys(TYPE_ICONS).map(t => <SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left">
              <th className="p-3">Name</th>
              <th className="p-3">Type</th>
              <th className="p-3">Environment</th>
              <th className="p-3">Criticality</th>
              <th className="p-3">Health</th>
              <th className="p-3">Hostname / IP</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No configuration items yet. {isItManager && 'Click "Add CI" to register one.'}</td></tr>
            ) : filtered.map(ci => {
              const h = healthMap[ci.id];
              return (
                <tr key={ci.id} className="border-t hover:bg-muted/20">
                  <td className="p-3 font-medium">
                    <Link to={`/itsm/cmdb/${ci.id}`} className="hover:underline">{ci.name}</Link>
                  </td>
                  <td className="p-3"><span className="inline-flex items-center gap-1.5">{TYPE_ICONS[ci.ci_type] ?? TYPE_ICONS.other}{ci.ci_type.replace('_', ' ')}</span></td>
                  <td className="p-3"><Badge variant="outline">{ci.environment}</Badge></td>
                  <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded ${CRIT_TONE[ci.criticality] ?? ''}`}>{ci.criticality}</span></td>
                  <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded ${HEALTH_TONE[h?.status ?? 'unknown']}`}>{h?.status ?? 'unknown'}</span></td>
                  <td className="p-3 text-muted-foreground">{ci.hostname || ci.ip_address || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Configuration Item</DialogTitle>
            <DialogDescription>Register a new CI in the CMDB.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Name *</Label><Input value={draft.name ?? ''} onChange={e => setDraft({ ...draft, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Type</Label>
                <Select value={draft.ci_type} onValueChange={v => setDraft({ ...draft, ci_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.keys(TYPE_ICONS).map(t => <SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Environment</Label>
                <Select value={draft.environment} onValueChange={v => setDraft({ ...draft, environment: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['production','staging','development','dr','other'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Criticality</Label>
                <Select value={draft.criticality} onValueChange={v => setDraft({ ...draft, criticality: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low','medium','high','critical'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Lifecycle</Label>
                <Select value={draft.lifecycle_status} onValueChange={v => setDraft({ ...draft, lifecycle_status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['planned','in_service','retired','decommissioned'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Hostname</Label><Input value={draft.hostname ?? ''} onChange={e => setDraft({ ...draft, hostname: e.target.value })} /></div>
              <div><Label>IP Address</Label><Input value={draft.ip_address ?? ''} onChange={e => setDraft({ ...draft, ip_address: e.target.value })} /></div>
              <div><Label>Vendor</Label><Input value={draft.vendor ?? ''} onChange={e => setDraft({ ...draft, vendor: e.target.value })} /></div>
              <div><Label>Location</Label><Input value={draft.location ?? ''} onChange={e => setDraft({ ...draft, location: e.target.value })} /></div>
            </div>
            <div><Label>Description</Label><Textarea rows={2} value={draft.description ?? ''} onChange={e => setDraft({ ...draft, description: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={!draft.name || save.isPending}>Save</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default Cmdb;
