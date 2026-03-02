import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useProjects } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { Users, FolderKanban, ArrowRightLeft, BarChart3, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

const MAX_RECOMMENDED_PROJECTS = 8;

const ProjectManagerManagement: React.FC = () => {
  const { projects, isLoading } = useProjects();
  const { activeUsers } = useUsers();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reassignDialog, setReassignDialog] = useState<{ projectId: string; projectName: string; currentPmId: string } | null>(null);
  const [newPmId, setNewPmId] = useState('');
  const [isReassigning, setIsReassigning] = useState(false);

  // PM-wise allocation data
  const pmAllocation = useMemo(() => {
    const map = new Map<string, { name: string; total: number; active: number; completed: number; onHold: number; atRisk: number; delayed: number; projects: typeof projects }>();

    projects.forEach(p => {
      const pmId = p.project_manager_id;
      const pmName = p.manager?.full_name || 'Unassigned';
      if (!map.has(pmId)) {
        map.set(pmId, { name: pmName, total: 0, active: 0, completed: 0, onHold: 0, atRisk: 0, delayed: 0, projects: [] });
      }
      const entry = map.get(pmId)!;
      entry.total++;
      if (p.status === 'active') entry.active++;
      else if (p.status === 'completed') entry.completed++;
      else if (p.status === 'on_hold') entry.onHold++;
      else if (p.status === 'at_risk') entry.atRisk++;
      else if (p.status === 'delayed') entry.delayed++;
      entry.projects.push(p);
    });

    return Array.from(map.entries()).map(([id, data]) => ({ id, ...data })).sort((a, b) => b.active - a.active);
  }, [projects]);

  const handleReassign = async () => {
    if (!reassignDialog || !newPmId) return;
    setIsReassigning(true);
    try {
      const { error } = await supabase
        .from('projects')
        .update({ project_manager_id: newPmId } as any)
        .eq('id', reassignDialog.projectId);
      if (error) throw error;

      // Also add the new PM to project_assignments if not already present
      const { data: existingAssignment } = await supabase
        .from('project_assignments')
        .select('id')
        .eq('project_id', reassignDialog.projectId)
        .eq('user_id', newPmId)
        .maybeSingle();

      if (!existingAssignment) {
        const { data: userData } = await supabase.auth.getUser();
        const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user!.id).single();
        await supabase.from('project_assignments').insert({
          project_id: reassignDialog.projectId,
          user_id: newPmId,
          tenant_id: profile?.tenant_id,
          assigned_by: userData.user!.id,
        });
      }

      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'PM Reassigned', description: `Project "${reassignDialog.projectName}" has been reassigned successfully.` });
      setReassignDialog(null);
      setNewPmId('');
    } catch (err: any) {
      toast({ title: 'Reassignment Failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsReassigning(false);
    }
  };

  const getWorkloadLevel = (active: number) => {
    if (active >= MAX_RECOMMENDED_PROJECTS) return { label: 'Overloaded', variant: 'destructive' as const, color: 'text-destructive' };
    if (active >= MAX_RECOMMENDED_PROJECTS * 0.75) return { label: 'High', variant: 'secondary' as const, color: 'text-warning' };
    if (active >= MAX_RECOMMENDED_PROJECTS * 0.5) return { label: 'Moderate', variant: 'outline' as const, color: 'text-foreground' };
    return { label: 'Light', variant: 'outline' as const, color: 'text-success' };
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-48 text-muted-foreground">Loading PM data…</div>;
  }

  const totalPMs = pmAllocation.length;
  const overloadedPMs = pmAllocation.filter(pm => pm.active >= MAX_RECOMMENDED_PROJECTS).length;
  const avgProjects = totalPMs > 0 ? Math.round(projects.filter(p => p.status === 'active').length / totalPMs) : 0;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Total PMs</span>
            </div>
            <div className="text-2xl font-bold">{totalPMs}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <FolderKanban className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Total Projects</span>
            </div>
            <div className="text-2xl font-bold">{projects.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Avg Active / PM</span>
            </div>
            <div className="text-2xl font-bold">{avgProjects}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span className="text-xs font-medium text-muted-foreground">Overloaded PMs</span>
            </div>
            <div className="text-2xl font-bold text-destructive">{overloadedPMs}</div>
          </CardContent>
        </Card>
      </div>

      {/* PM Allocation Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" /> PM-wise Project Allocation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project Manager</TableHead>
                  <TableHead className="text-center">Active</TableHead>
                  <TableHead className="text-center">Completed</TableHead>
                  <TableHead className="text-center">On Hold</TableHead>
                  <TableHead className="text-center">At Risk</TableHead>
                  <TableHead className="text-center">Total</TableHead>
                  <TableHead>Workload</TableHead>
                  <TableHead className="text-right">Capacity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pmAllocation.map(pm => {
                  const workload = getWorkloadLevel(pm.active);
                  const capacityPct = Math.min(100, Math.round((pm.active / MAX_RECOMMENDED_PROJECTS) * 100));
                  return (
                    <TableRow key={pm.id}>
                      <TableCell className="font-medium">{pm.name}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="default" className="min-w-[28px] justify-center">{pm.active}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="min-w-[28px] justify-center">{pm.completed}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="min-w-[28px] justify-center">{pm.onHold}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="destructive" className="min-w-[28px] justify-center">{pm.atRisk + pm.delayed}</Badge>
                      </TableCell>
                      <TableCell className="text-center font-semibold">{pm.total}</TableCell>
                      <TableCell>
                        <Badge variant={workload.variant} className="text-xs">{workload.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <Progress value={capacityPct} className="w-16 h-2" />
                          <span className="text-xs text-muted-foreground w-8 text-right">{capacityPct}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* All Projects with PM Assignment */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4" /> Project ↔ PM Assignment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Current PM</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project: any) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium max-w-[200px] truncate">{project.project_name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{project.client?.business_name || '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                          {(project.manager?.full_name || 'U')[0]}
                        </div>
                        <span className="text-sm">{project.manager?.full_name || 'Unassigned'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          project.status === 'active' ? 'default' :
                          project.status === 'completed' ? 'outline' :
                          project.status === 'at_risk' || project.status === 'delayed' ? 'destructive' : 'secondary'
                        }
                        className="text-[10px] capitalize"
                      >
                        {project.status.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {(project.project_category || 'general').replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => setReassignDialog({
                          projectId: project.id,
                          projectName: project.project_name,
                          currentPmId: project.project_manager_id,
                        })}
                      >
                        <ArrowRightLeft className="h-3 w-3 mr-1" /> Reassign
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Reassign Dialog */}
      <Dialog open={!!reassignDialog} onOpenChange={() => { setReassignDialog(null); setNewPmId(''); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Project Manager</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-muted-foreground">Project</span>
              <p className="font-semibold">{reassignDialog?.projectName}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Current PM</span>
              <p className="font-semibold">
                {activeUsers.find(u => u.id === reassignDialog?.currentPmId)?.full_name || 'Unassigned'}
              </p>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground block mb-1">New Project Manager *</span>
              <Select value={newPmId} onValueChange={setNewPmId}>
                <SelectTrigger><SelectValue placeholder="Select new PM" /></SelectTrigger>
                <SelectContent>
                  {activeUsers
                    .filter(u => u.id !== reassignDialog?.currentPmId)
                    .map(u => {
                      const pmData = pmAllocation.find(pm => pm.id === u.id);
                      const activeCount = pmData?.active || 0;
                      const workload = activeCount >= MAX_RECOMMENDED_PROJECTS ? ' ⚠️' : '';
                      return (
                        <SelectItem key={u.id} value={u.id}>
                          {u.full_name} ({activeCount} active){workload}
                        </SelectItem>
                      );
                    })}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleReassign}
              disabled={!newPmId || isReassigning}
              className="w-full"
            >
              {isReassigning ? 'Reassigning…' : 'Confirm Reassignment'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectManagerManagement;
