import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers } from '@/hooks/useUsers';
import { useToast } from '@/hooks/use-toast';
import { GitBranch, Building2, Users, UserCircle, Plus, ChevronDown, ChevronRight } from 'lucide-react';

interface TreeNode {
  id: string;
  name: string;
  type: 'tenant' | 'branch' | 'department' | 'team' | 'user';
  children: TreeNode[];
  meta?: Record<string, any>;
}

const OrgTreePanel: React.FC = () => {
  const { tenantId } = useAuth();
  const { activeUsers } = useUsers();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: branches = [] } = useQuery({
    queryKey: ['branches-tree'],
    queryFn: async () => {
      const { data, error } = await supabase.from('branches').select('*').eq('is_active', true);
      if (error) throw error;
      return data;
    },
  });

  const { data: departments = [] } = useQuery({
    queryKey: ['departments-tree'],
    queryFn: async () => {
      const { data, error } = await supabase.from('departments').select('*').eq('is_active', true);
      if (error) throw error;
      return data;
    },
  });

  const { data: teams = [] } = useQuery({
    queryKey: ['teams-tree'],
    queryFn: async () => {
      const { data, error } = await supabase.from('teams').select('*').eq('is_active', true);
      if (error) throw error;
      return data;
    },
  });

  // Build tree
  const buildTree = (): TreeNode => {
    const root: TreeNode = { id: 'tenant', name: 'Organization', type: 'tenant', children: [] };

    branches.forEach(branch => {
      const branchNode: TreeNode = { id: branch.id, name: branch.name, type: 'branch', children: [] };

      const branchDepts = departments.filter((d: any) => d.branch_id === branch.id);
      branchDepts.forEach((dept: any) => {
        const deptNode: TreeNode = { id: dept.id, name: dept.department_name, type: 'department', children: [] };

        const deptTeams = teams.filter((t: any) => t.department_id === dept.id);
        deptTeams.forEach((team: any) => {
          const teamNode: TreeNode = { id: team.id, name: team.team_name, type: 'team', children: [] };

          const teamUsers = activeUsers.filter(u => (u as any).team_id === team.id);
          teamUsers.forEach(u => {
            teamNode.children.push({ id: u.id, name: u.full_name, type: 'user', children: [], meta: { role: u.role } });
          });

          deptNode.children.push(teamNode);
        });

        // Users in dept but no team
        const deptUsers = activeUsers.filter(u => u.branch_id === branch.id && !(u as any).team_id);
        deptUsers.forEach(u => {
          deptNode.children.push({ id: u.id, name: u.full_name, type: 'user', children: [], meta: { role: u.role } });
        });

        branchNode.children.push(deptNode);
      });

      // Unassigned departments (no branch_id)
      const branchUsers = activeUsers.filter(u => u.branch_id === branch.id);
      // Add branch-level users not in departments
      root.children.push(branchNode);
    });

    // Users without branch
    const unassignedUsers = activeUsers.filter(u => !u.branch_id);
    if (unassignedUsers.length > 0) {
      const unassigned: TreeNode = { id: 'unassigned', name: 'Unassigned', type: 'branch', children: [] };
      unassignedUsers.forEach(u => {
        unassigned.children.push({ id: u.id, name: u.full_name, type: 'user', children: [], meta: { role: u.role } });
      });
      root.children.push(unassigned);
    }

    return root;
  };

  const tree = buildTree();

  // Team creation
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamBranch, setNewTeamBranch] = useState('');
  const [newTeamDept, setNewTeamDept] = useState('');

  const createTeam = useMutation({
    mutationFn: async () => {
      if (!tenantId || !newTeamName) throw new Error('Missing data');
      const { error } = await supabase.from('teams').insert({
        tenant_id: tenantId,
        team_name: newTeamName,
        branch_id: newTeamBranch || null,
        department_id: newTeamDept || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams-tree'] });
      toast({ title: 'Team created' });
      setTeamDialogOpen(false);
      setNewTeamName('');
    },
    onError: (e: Error) => {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="h-4.5 w-4.5" />
            Organization Hierarchy
          </CardTitle>
          <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />Add Team
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Create Team</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Input placeholder="Team Name" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} />
                <Select value={newTeamBranch} onValueChange={setNewTeamBranch}>
                  <SelectTrigger><SelectValue placeholder="Branch (optional)" /></SelectTrigger>
                  <SelectContent>
                    {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={newTeamDept} onValueChange={setNewTeamDept}>
                  <SelectTrigger><SelectValue placeholder="Department (optional)" /></SelectTrigger>
                  <SelectContent>
                    {departments.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.department_name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button onClick={() => createTeam.mutate()} disabled={!newTeamName} className="w-full">Create</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-xs text-muted-foreground">Tenant → Branch → Department → Team → User. Access flows downward only.</p>
      </CardHeader>
      <CardContent>
        <OrgTreeNode node={tree} level={0} />
      </CardContent>
    </Card>
  );
};

const TYPE_ICONS: Record<string, React.ReactNode> = {
  tenant: <Building2 className="h-4 w-4 text-primary" />,
  branch: <GitBranch className="h-4 w-4 text-amber-500" />,
  department: <Users className="h-4 w-4 text-blue-500" />,
  team: <Users className="h-3.5 w-3.5 text-green-500" />,
  user: <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />,
};

const OrgTreeNode: React.FC<{ node: TreeNode; level: number }> = ({ node, level }) => {
  const [expanded, setExpanded] = useState(level < 2);
  const hasChildren = node.children.length > 0;

  return (
    <div style={{ paddingLeft: level * 16 }}>
      <div
        className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50 cursor-pointer"
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        {hasChildren ? (
          expanded ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <span className="w-3.5" />
        )}
        {TYPE_ICONS[node.type]}
        <span className="text-sm font-medium">{node.name}</span>
        {node.meta?.role && (
          <Badge variant="secondary" className="text-[9px] ml-auto">{node.meta.role}</Badge>
        )}
        {hasChildren && node.type !== 'user' && (
          <Badge variant="outline" className="text-[9px] ml-auto">{node.children.length}</Badge>
        )}
      </div>
      {expanded && hasChildren && (
        <div>
          {node.children.map(child => (
            <OrgTreeNode key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export default OrgTreePanel;
