import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, UserPlus, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAppraisalCycles, useAppraisals, useUpsertAppraisal } from '@/hooks/useAppraisals';
import { DEPARTMENT_OPTIONS, finalRatingLabel } from '@/lib/appraisal/sections';

const sb: any = supabase;

const useProfiles = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['appraisal_profiles', tenantId], enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await sb.from('profiles').select('id, full_name, email')
        .eq('tenant_id', tenantId).order('full_name');
      if (error) throw error;
      return (data || []) as { id: string; full_name: string; email: string }[];
    },
  });
};

const AssignDialog: React.FC<{ cycleId: string; existing: Set<string> }> = ({ cycleId, existing }) => {
  const [open, setOpen] = useState(false);
  const { data: profiles = [] } = useProfiles();
  const [empId, setEmpId] = useState<string>('');
  const [managerId, setManagerId] = useState<string>('');
  const [deptHeadId, setDeptHeadId] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const upsert = useUpsertAppraisal();

  const reset = () => { setEmpId(''); setManagerId(''); setDeptHeadId(''); setDepartment(''); };

  const submit = async () => {
    if (!empId) return;
    await upsert.mutateAsync({
      cycle_id: cycleId, employee_user_id: empId,
      manager_user_id: managerId || null, dept_head_user_id: deptHeadId || null,
      department_key: department || null, status: 'draft',
    } as any);
    reset(); setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild><Button><UserPlus className="h-4 w-4 mr-1" /> Assign Employee</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Assign Appraisal</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Employee</Label>
            <Select value={empId} onValueChange={setEmpId}>
              <SelectTrigger><SelectValue placeholder="Choose employee" /></SelectTrigger>
              <SelectContent>
                {profiles.filter(p => !existing.has(p.id)).map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>
                {DEPARTMENT_OPTIONS.map(d => <SelectItem key={d.key} value={d.key}>{d.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Reporting Manager</Label>
            <Select value={managerId} onValueChange={setManagerId}>
              <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
              <SelectContent>
                {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Department Head</Label>
            <Select value={deptHeadId} onValueChange={setDeptHeadId}>
              <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
              <SelectContent>
                {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!empId}>Assign</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const AppraisalCycleDetail: React.FC = () => {
  const { cycleId = '' } = useParams();
  const navigate = useNavigate();
  const { data: cycles = [] } = useAppraisalCycles();
  const cycle = cycles.find((c) => c.id === cycleId);
  const { data: appraisals = [], isLoading } = useAppraisals({ cycleId });
  const { data: profiles = [] } = useProfiles();
  const pMap = useMemo(() => new Map(profiles.map(p => [p.id, p])), [profiles]);
  const existing = useMemo(() => new Set(appraisals.map(a => a.employee_user_id)), [appraisals]);

  return (
    <MainLayout allowedRoles={['admin', 'tenant_admin', 'founder', 'hr_executive']}>
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button variant="ghost" size="sm" onClick={() => navigate('/hr/appraisals')}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
        </div>
        <div className="flex items-end justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">{cycle?.name || 'Cycle'}</h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">{cycle?.period_start} → {cycle?.period_end} · <Badge variant="outline" className="capitalize">{cycle?.status}</Badge></p>
          </div>
          <AssignDialog cycleId={cycleId} existing={existing} />
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Assigned Appraisals ({appraisals.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            {isLoading ? <div className="p-6 text-sm text-muted-foreground">Loading…</div>
              : appraisals.length === 0 ? <div className="p-6 text-sm text-muted-foreground text-center">No employees assigned yet.</div>
              : (
                <div className="divide-y">
                  {appraisals.map((a) => {
                    const emp = pMap.get(a.employee_user_id);
                    const mgr = a.manager_user_id ? pMap.get(a.manager_user_id) : null;
                    return (
                      <Link key={a.id} to={`/hr/appraisals/${a.id}`} className="flex items-center justify-between p-3 hover:bg-muted/40 transition">
                        <div className="min-w-0">
                          <div className="font-medium">{emp?.full_name || emp?.email || a.employee_user_id.slice(0, 8)}</div>
                          <div className="text-xs text-muted-foreground">
                            {a.department_key || '—'} · Manager: {mgr?.full_name || mgr?.email || '—'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-sm font-semibold">{a.final_score != null ? `${a.final_score}` : '—'}</div>
                            <div className="text-xs text-muted-foreground">{finalRatingLabel(a.final_score)}</div>
                          </div>
                          <Badge variant="outline" className="capitalize">{a.status.replace(/_/g, ' ')}</Badge>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default AppraisalCycleDetail;
