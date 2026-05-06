import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2 } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';

const PROJECT_TEMPLATES = [
  { name: 'Website Revamp', desc: 'Marketing website redesign and CMS migration', priority: 'high', billable: 'fixed' },
  { name: 'Mobile App Phase 1', desc: 'iOS & Android MVP build', priority: 'high', billable: 'time_and_material' },
  { name: 'CRM Implementation', desc: 'Salesforce-style rollout for sales team', priority: 'medium', billable: 'fixed' },
  { name: 'Data Migration', desc: 'Legacy DB to PostgreSQL migration', priority: 'medium', billable: 'time_and_material' },
  { name: 'Internal Dashboard', desc: 'Operations BI dashboard build', priority: 'low', billable: 'fixed' },
];

const TASK_TEMPLATES = [
  { title: 'Kickoff meeting with stakeholders', priority: 'high', days: 1 },
  { title: 'Requirements gathering & BRD', priority: 'high', days: 3 },
  { title: 'Technical architecture review', priority: 'medium', days: 5 },
  { title: 'UI/UX wireframes', priority: 'medium', days: 7 },
  { title: 'Sprint 1 development', priority: 'medium', days: 10 },
  { title: 'QA test cases', priority: 'medium', days: 12 },
  { title: 'Internal demo & feedback', priority: 'low', days: 14 },
  { title: 'UAT with client', priority: 'high', days: 18 },
  { title: 'Production deployment', priority: 'urgent', days: 21 },
  { title: 'Post-go-live support', priority: 'low', days: 25 },
];

interface Props {
  trigger?: React.ReactNode;
}

const SeedDemoDataDialog: React.FC<Props> = ({ trigger }) => {
  const [open, setOpen] = useState(false);
  const { activeUsers } = useUsers();
  const { user } = useAuth();
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { canViewAllData } = useOwnershipAccess();

  const [userId, setUserId] = useState<string>('');
  const [projectCount, setProjectCount] = useState(3);
  const [taskCount, setTaskCount] = useState(8);
  const [loading, setLoading] = useState(false);

  const { data: clients = [] } = useQuery({
    queryKey: ['seed_clients_min'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').limit(10);
      return data || [];
    },
    enabled: open,
  });

  const eligible = useMemo(
    () => activeUsers.filter((u) => !!u.full_name).sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [activeUsers]
  );

  if (!canViewAllData) return null;

  const handleSeed = async () => {
    if (!userId) { toast({ title: 'Please select a user', variant: 'destructive' }); return; }
    if (!tenant?.id || !user?.id) { toast({ title: 'Missing tenant context', variant: 'destructive' }); return; }
    if (clients.length === 0) {
      toast({ title: 'No clients found', description: 'Create at least one client before seeding.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const stamp = new Date().toLocaleDateString();
      const targetUser = eligible.find((u) => u.id === userId);
      const userLabel = targetUser?.full_name || 'User';

      // 1. Create projects assigned to user
      const projectsToInsert = PROJECT_TEMPLATES.slice(0, projectCount).map((p, i) => ({
        project_name: `[Demo] ${p.name} — ${userLabel}`,
        description: `${p.desc} (seeded ${stamp})`,
        client_id: clients[i % clients.length].id,
        project_manager_id: userId,
        status: 'active',
        priority: p.priority,
        billable_type: p.billable,
        currency: 'INR',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        created_by: user.id,
      }));

      const { data: createdProjects, error: pErr } = await supabase
        .from('projects')
        .insert(projectsToInsert as any)
        .select('id, project_name');
      if (pErr) throw pErr;

      // 2. Project assignments (creator + assigned user)
      const assignmentRows = (createdProjects || []).flatMap((proj) => {
        const set = new Set([userId, user.id]);
        return [...set].map((uid) => ({
          project_id: proj.id,
          user_id: uid,
          tenant_id: tenant.id,
          assigned_by: user.id,
        }));
      });
      if (assignmentRows.length) {
        await supabase.from('project_assignments').insert(assignmentRows as any);
      }

      // 3. Distribute tasks across the created projects, owned by user
      const projects = createdProjects || [];
      const tasksToInsert = TASK_TEMPLATES.slice(0, taskCount).map((t, i) => {
        const project = projects[i % Math.max(projects.length, 1)];
        const due = new Date(Date.now() + t.days * 86400000).toISOString();
        return {
          title: `[Demo] ${t.title}`,
          description: `Sample task for ${project?.project_name || 'demo'}`,
          owner_id: userId,
          assigned_by: user.id,
          due_date: due,
          priority: t.priority,
          status: i === 0 ? 'in_progress' : 'open',
          project_id: project?.id || null,
          is_billable: true,
          is_auto_created: false,
        };
      });

      if (tasksToInsert.length) {
        const { error: tErr } = await supabase.from('tasks').insert(tasksToInsert as any);
        if (tErr) throw tErr;
      }

      toast({
        title: 'Demo data seeded',
        description: `${projects.length} projects and ${tasksToInsert.length} tasks assigned to ${userLabel}.`,
      });

      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      qc.invalidateQueries({ queryKey: ['my_project_memberships'] });
      setOpen(false);
    } catch (e: any) {
      toast({ title: 'Failed to seed', description: e.message || String(e), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Seed Demo Data
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Seed Sample Projects & Tasks
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Assign to user *</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger><SelectValue placeholder="Select a user" /></SelectTrigger>
              <SelectContent>
                {eligible.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Projects ({projectCount})</Label>
              <Input type="number" min={1} max={5} value={projectCount}
                onChange={(e) => setProjectCount(Math.min(5, Math.max(1, +e.target.value || 1)))} />
            </div>
            <div>
              <Label>Tasks ({taskCount})</Label>
              <Input type="number" min={1} max={10} value={taskCount}
                onChange={(e) => setTaskCount(Math.min(10, Math.max(1, +e.target.value || 1)))} />
            </div>
          </div>

          <p className="text-xs text-muted-foreground bg-muted/40 p-2 rounded">
            Creates demo projects (prefixed <code>[Demo]</code>) with the selected user as Project Manager,
            and tasks owned by that user. Uses your existing clients.
          </p>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={loading}>Cancel</Button>
          <Button onClick={handleSeed} disabled={loading || !userId}>
            {loading && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
            Generate Demo Data
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SeedDemoDataDialog;
