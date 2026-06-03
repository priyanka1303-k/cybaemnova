import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Building2, BadgeCheck, Network, Pencil } from 'lucide-react';
import { useDivisions, useDesignations, useReportingLines, type Division, type Designation } from '@/hooks/useOrgStructure';
import { useHREmployees } from '@/hooks/useHRModule';
import UnifiedEmployeeProfile from './UnifiedEmployeeProfile';

const DivisionsPanel: React.FC = () => {
  const { data: divisions = [], upsert, remove } = useDivisions();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Division> | null>(null);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base"><Building2 className="h-4 w-4" />Divisions</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={() => setEditing({})}><Plus className="h-3.5 w-3.5 mr-1" />Add</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Division</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={editing?.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><Label>Code</Label><Input value={editing?.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value })} /></div>
              <div><Label>Description</Label><Input value={editing?.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button onClick={async () => { if (!editing?.name) return; await upsert.mutateAsync(editing as any); setOpen(false); }}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-2">
        {divisions.length === 0 && <p className="text-sm text-muted-foreground">No divisions yet.</p>}
        {divisions.map(d => (
          <div key={d.id} className="flex items-center justify-between border rounded-md p-2.5">
            <div>
              <div className="text-sm font-medium">{d.name} {d.code && <span className="text-muted-foreground">· {d.code}</span>}</div>
              {d.description && <div className="text-xs text-muted-foreground">{d.description}</div>}
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => { setEditing(d); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button size="icon" variant="ghost" onClick={() => remove.mutate(d.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

const DesignationsPanel: React.FC = () => {
  const { data: designations = [], upsert, remove } = useDesignations();
  const { data: divisions = [] } = useDivisions();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Designation> | null>(null);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base"><BadgeCheck className="h-4 w-4" />Designations</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={() => setEditing({})}><Plus className="h-3.5 w-3.5 mr-1" />Add</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Designation</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={editing?.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><Label>Code</Label><Input value={editing?.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value })} /></div>
              <div><Label>Level</Label><Input type="number" value={editing?.level ?? ''} onChange={(e) => setEditing({ ...editing, level: e.target.value ? parseInt(e.target.value) : null })} /></div>
              <div>
                <Label>Division</Label>
                <Select value={editing?.division_id || ''} onValueChange={(v) => setEditing({ ...editing, division_id: v || null })}>
                  <SelectTrigger><SelectValue placeholder="Select division" /></SelectTrigger>
                  <SelectContent>{divisions.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={async () => { if (!editing?.name) return; await upsert.mutateAsync(editing as any); setOpen(false); }}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-2">
        {designations.length === 0 && <p className="text-sm text-muted-foreground">No designations yet.</p>}
        {designations.map(d => {
          const div = divisions.find(x => x.id === d.division_id);
          return (
            <div key={d.id} className="flex items-center justify-between border rounded-md p-2.5">
              <div className="flex items-center gap-2">
                <div className="text-sm font-medium">{d.name}</div>
                {d.level != null && <Badge variant="secondary">L{d.level}</Badge>}
                {div && <Badge variant="outline">{div.name}</Badge>}
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => { setEditing(d); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" onClick={() => remove.mutate(d.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

const ReportingLinesPanel: React.FC<{ onOpenProfile: (id: string) => void }> = ({ onOpenProfile }) => {
  const { data: employees = [] } = useHREmployees();
  const { setManager } = useReportingLines();
  const [emp, setEmp] = useState<string>('');
  const [mgr, setMgr] = useState<string>('');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Network className="h-4 w-4" />Set Reporting Line</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Employee</Label>
            <Select value={emp} onValueChange={setEmp}>
              <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>{employees.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Reports to</Label>
            <Select value={mgr} onValueChange={setMgr}>
              <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
              <SelectContent>{employees.filter((e: any) => e.id !== emp).map((e: any) => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button disabled={!emp || !mgr} onClick={() => setManager.mutate({ employee_id: emp, manager_id: mgr })}>Assign</Button>
          </div>
        </div>
        <div className="border-t pt-3">
          <div className="text-xs font-medium text-muted-foreground mb-2">Current reporting</div>
          <div className="space-y-1 max-h-72 overflow-auto">
            {employees.filter((e: any) => (e as any).reporting_manager_id).map((e: any) => {
              const m = employees.find((x: any) => x.id === (e as any).reporting_manager_id);
              return (
                <div key={e.id} className="flex items-center justify-between text-sm border rounded px-2 py-1.5">
                  <button className="hover:underline text-left" onClick={() => onOpenProfile(e.id)}>{e.full_name}</button>
                  <span className="text-muted-foreground">→ {m?.full_name || '—'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const OrgChart: React.FC<{ onOpenProfile: (id: string) => void }> = ({ onOpenProfile }) => {
  const { data: employees = [] } = useHREmployees();
  const tree = useMemo(() => {
    const byMgr: Record<string, any[]> = {};
    employees.forEach((e: any) => {
      const k = (e as any).reporting_manager_id || 'root';
      (byMgr[k] = byMgr[k] || []).push(e);
    });
    return byMgr;
  }, [employees]);

  const renderNode = (id: string, depth = 0): React.ReactNode => {
    const children = tree[id] || [];
    if (children.length === 0) return null;
    return (
      <ul className={depth === 0 ? 'space-y-1' : 'pl-5 border-l border-dashed border-border space-y-1'}>
        {children.map((c: any) => (
          <li key={c.id}>
            <button onClick={() => onOpenProfile(c.id)} className="text-sm hover:underline">
              {c.full_name} {c.designation && <span className="text-muted-foreground">· {c.designation}</span>}
            </button>
            {renderNode(c.id, depth + 1)}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Org Chart</CardTitle></CardHeader>
      <CardContent>
        {employees.length === 0 ? <p className="text-sm text-muted-foreground">No employees.</p> : renderNode('root')}
      </CardContent>
    </Card>
  );
};

const OrgStructureHub: React.FC = () => {
  const [profileId, setProfileId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Organization Structure</h2>
        <p className="text-sm text-muted-foreground">Manage divisions, designations, and reporting lines. Click any employee to open their unified profile.</p>
      </div>
      <Tabs defaultValue="structure">
        <TabsList>
          <TabsTrigger value="structure">Structure</TabsTrigger>
          <TabsTrigger value="reporting">Reporting Lines</TabsTrigger>
          <TabsTrigger value="chart">Org Chart</TabsTrigger>
        </TabsList>
        <TabsContent value="structure">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <DivisionsPanel />
            <DesignationsPanel />
          </div>
        </TabsContent>
        <TabsContent value="reporting"><ReportingLinesPanel onOpenProfile={setProfileId} /></TabsContent>
        <TabsContent value="chart"><OrgChart onOpenProfile={setProfileId} /></TabsContent>
      </Tabs>
      <UnifiedEmployeeProfile employeeId={profileId} open={!!profileId} onClose={() => setProfileId(null)} />
    </div>
  );
};

export default OrgStructureHub;
