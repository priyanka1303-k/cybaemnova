import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Network, Plus, Trash2 } from 'lucide-react';
import { useSuccessionPlans, useUpsertSuccessionPlan, useDeleteSuccessionPlan, type SuccessionPlan } from '@/hooks/useAppraisalPhase3';
import { useEnhancedUsers } from '@/hooks/useEnhancedUsers';

const READINESS = [
  { value: 'ready_now', label: 'Ready Now', color: 'bg-emerald-500' },
  { value: 'ready_1yr', label: 'Ready in 1 yr', color: 'bg-blue-500' },
  { value: 'ready_2yr', label: 'Ready in 2 yr', color: 'bg-yellow-500' },
  { value: 'developing', label: 'Developing', color: 'bg-orange-500' },
  { value: 'not_suitable', label: 'Not Suitable', color: 'bg-red-500' },
] as const;

const SuccessionPlanning: React.FC = () => {
  const { data: plans = [] } = useSuccessionPlans();
  const { data: users = [] } = useEnhancedUsers();
  const upsert = useUpsertSuccessionPlan();
  const del = useDeleteSuccessionPlan();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<SuccessionPlan> | null>(null);

  const nameOf = (uid: string) => users.find((u: any) => u.id === uid)?.full_name || users.find((u: any) => u.id === uid)?.email || uid.slice(0, 8);

  const grid = useMemo(() => {
    // 9-box: rows=potential 3, cols=performance 3 → buckets
    const buckets: Record<string, SuccessionPlan[]> = {};
    plans.forEach(p => {
      const pf = Number(p.performance_score || 0); const pt = Number(p.potential_score || 0);
      const r = pt >= 80 ? 'high' : pt >= 50 ? 'med' : 'low';
      const c = pf >= 80 ? 'high' : pf >= 50 ? 'med' : 'low';
      const k = `${r}-${c}`; (buckets[k] = buckets[k] || []).push(p);
    });
    return buckets;
  }, [plans]);

  const openNew = () => { setEditing({ readiness_level: 'developing', position_title: '' }); setOpen(true); };
  const openEdit = (p: SuccessionPlan) => { setEditing(p); setOpen(true); };

  const save = () => {
    if (!editing?.employee_id || !editing?.position_title) return;
    upsert.mutate(editing as any, { onSuccess: () => setOpen(false) });
  };

  const boxLabel: Record<string, string> = {
    'high-high': 'Star', 'high-med': 'High Potential', 'high-low': 'Enigma',
    'med-high': 'High Performer', 'med-med': 'Core', 'med-low': 'Inconsistent',
    'low-high': 'Solid Performer', 'low-med': 'Effective', 'low-low': 'Risk',
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2"><Network className="h-5 w-5" /> Succession Planning</h1>
            <p className="text-xs text-muted-foreground">9-box grid mapping performance vs potential</p>
          </div>
          <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Add Plan</Button>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">9-Box Talent Grid</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-[80px_1fr_1fr_1fr] gap-1 text-xs">
              <div></div>
              <div className="text-center font-medium text-muted-foreground py-1">Low Performance</div>
              <div className="text-center font-medium text-muted-foreground py-1">Medium</div>
              <div className="text-center font-medium text-muted-foreground py-1">High Performance</div>
              {(['high', 'med', 'low'] as const).map(row => (
                <React.Fragment key={row}>
                  <div className="flex items-center justify-end pr-2 text-muted-foreground font-medium capitalize">{row} Pot.</div>
                  {(['low', 'med', 'high'] as const).map(col => {
                    const items = grid[`${row}-${col}`] || [];
                    return (
                      <div key={col} className="border rounded p-2 min-h-[80px] bg-muted/20">
                        <div className="text-[10px] uppercase text-muted-foreground mb-1">{boxLabel[`${row}-${col}`]}</div>
                        <div className="space-y-1">
                          {items.map(p => (
                            <button key={p.id} onClick={() => openEdit(p)} className="block w-full text-left text-xs px-1.5 py-0.5 rounded bg-background hover:bg-accent border">
                              {nameOf(p.employee_id)}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">All Succession Plans</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {plans.length === 0 && <p className="text-xs text-muted-foreground">No plans yet.</p>}
              {plans.map(p => {
                const r = READINESS.find(x => x.value === p.readiness_level);
                return (
                  <div key={p.id} className="flex items-center justify-between border-b last:border-0 py-2 text-sm">
                    <div className="flex-1">
                      <div className="font-medium">{nameOf(p.employee_id)} → {p.position_title}</div>
                      <div className="text-xs text-muted-foreground">Perf: {p.performance_score ?? '—'} · Pot: {p.potential_score ?? '—'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${r?.color} text-white`}>{r?.label}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => del.mutate(p.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Succession Plan</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Employee</Label>
                <Select value={editing?.employee_id || ''} onValueChange={(v) => setEditing(p => ({ ...p, employee_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>{users.map((u: any) => <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Target Position</Label>
                <Input value={editing?.position_title || ''} onChange={(e) => setEditing(p => ({ ...p, position_title: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Readiness</Label>
                <Select value={editing?.readiness_level || 'developing'} onValueChange={(v) => setEditing(p => ({ ...p, readiness_level: v as any }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{READINESS.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Performance Score (0–100)</Label>
                  <Input type="number" value={editing?.performance_score?.toString() || ''} onChange={(e) => setEditing(p => ({ ...p, performance_score: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div>
                  <Label className="text-xs">Potential Score (0–100)</Label>
                  <Input type="number" value={editing?.potential_score?.toString() || ''} onChange={(e) => setEditing(p => ({ ...p, potential_score: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Development Actions</Label>
                <Textarea rows={2} value={editing?.development_actions || ''} onChange={(e) => setEditing(p => ({ ...p, development_actions: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Notes</Label>
                <Textarea rows={2} value={editing?.notes || ''} onChange={(e) => setEditing(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={save}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default SuccessionPlanning;
