import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, Users } from 'lucide-react';
import { useAppraisalCycles, useUpsertCycle, type AppraisalCycle } from '@/hooks/useAppraisals';
import { useAppraisalAccess } from '@/lib/appraisal/permissions';
import { Lock } from 'lucide-react';

const StatusBadge: React.FC<{ s: string }> = ({ s }) => {
  const v = s === 'active' ? 'default' : s === 'closed' ? 'secondary' : 'outline';
  return <Badge variant={v as any} className="capitalize">{s}</Badge>;
};

const CycleDialog: React.FC<{ cycle?: AppraisalCycle; trigger: React.ReactNode }> = ({ cycle, trigger }) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<AppraisalCycle>>(cycle ?? { name: '', period_start: '', period_end: '', status: 'draft', description: '' });
  const upsert = useUpsertCycle();
  const submit = async () => {
    await upsert.mutateAsync({ ...form, id: cycle?.id });
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{cycle ? 'Edit' : 'New'} Appraisal Cycle</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="FY 2026 Annual Appraisal" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Period Start</Label><Input type="date" value={form.period_start || ''} onChange={(e) => setForm({ ...form, period_start: e.target.value })} /></div>
            <div><Label>Period End</Label><Input type="date" value={form.period_end || ''} onChange={(e) => setForm({ ...form, period_end: e.target.value })} /></div>
          </div>
          <div><Label>Status</Label>
            <Select value={form.status || 'draft'} onValueChange={(v) => setForm({ ...form, status: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Description</Label><Textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!form.name || !form.period_start || !form.period_end}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const AppraisalCycles: React.FC = () => {
  const navigate = useNavigate();
  const { data: cycles = [], isLoading } = useAppraisalCycles();
  const access = useAppraisalAccess();

  return (
    <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'super_admin', 'hr_executive', 'auditor']}>
      <div className="space-y-4">
        <div className="flex items-end justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight flex items-center gap-2">
              Performance Appraisals
              {access.isReadOnly && <Badge variant="outline" className="gap-1"><Lock className="h-3 w-3" /> Read-only</Badge>}
            </h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">Run appraisal cycles, monitor progress and approve performance reviews.</p>
          </div>
          {access.can('create_cycle') && (
            <CycleDialog trigger={<Button size="sm"><Plus className="h-4 w-4 mr-1" /> New Cycle</Button>} />
          )}
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : cycles.length === 0 ? (
          <Card><CardContent className="py-10 text-center text-muted-foreground">
            <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <div>No appraisal cycles yet. Create your first cycle to get started.</div>
          </CardContent></Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {cycles.map((c) => (
              <Card key={c.id} className="hover:shadow-md transition cursor-pointer" onClick={() => navigate(`/hr/appraisals/cycles/${c.id}`)}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-base">{c.name}</CardTitle>
                    <StatusBadge s={c.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {c.period_start} → {c.period_end}
                  </div>
                  {c.description && <div className="text-muted-foreground line-clamp-2">{c.description}</div>}
                  <div className="flex items-center gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); navigate(`/hr/appraisals/cycles/${c.id}`); }}>
                      <Users className="h-3.5 w-3.5 mr-1" /> Manage
                    </Button>
                    {access.can('create_cycle') && (
                      <CycleDialog cycle={c} trigger={<Button size="sm" variant="ghost" onClick={(e) => e.stopPropagation()}>Edit</Button>} />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default AppraisalCycles;
