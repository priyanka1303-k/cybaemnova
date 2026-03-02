import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useUsers } from '@/hooks/useUsers';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Eye, Check, X, Shield } from 'lucide-react';

const MODULE_LIST = [
  'dashboard', 'leads', 'closures', 'delivery', 'calling_tracker',
  'performance', 'targets', 'incentives', 'settings', 'integrations',
  'ai_insights', 'projects', 'reports', 'billing',
];

const AccessSimulationPanel: React.FC = () => {
  const { activeUsers } = useUsers();
  const { roles, moduleAccess } = useAccessControl();
  const [selectedUserId, setSelectedUserId] = useState('');

  const selectedUser = activeUsers.find(u => u.id === selectedUserId);
  const selectedRoleKey = selectedUser?.role;
  const selectedRole = roles.find(r => r.role_key === selectedRoleKey);

  // Get projects accessible by user
  const { data: accessibleProjects = [] } = useQuery({
    queryKey: ['sim-projects', selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      // Check project_assignments
      const { data: assignments } = await supabase
        .from('project_assignments')
        .select('project_id, projects(project_name, status)')
        .eq('user_id', selectedUserId);

      // Check project_access_control
      const { data: acl } = await supabase
        .from('project_access_control')
        .select('project_id, access_level, projects:project_id(project_name, status)')
        .eq('user_id', selectedUserId);

      // Check projects where user is manager
      const { data: managed } = await supabase
        .from('projects')
        .select('id, project_name, status')
        .eq('project_manager_id', selectedUserId);

      const projectMap = new Map<string, { name: string; status: string; source: string; access_level?: string }>();

      (assignments || []).forEach((a: any) => {
        if (a.projects) {
          projectMap.set(a.project_id, { name: a.projects.project_name, status: a.projects.status, source: 'assignment' });
        }
      });
      (acl || []).forEach((a: any) => {
        const existing = projectMap.get(a.project_id);
        if (a.projects) {
          projectMap.set(a.project_id, {
            name: a.projects.project_name || existing?.name || '',
            status: a.projects.status || existing?.status || '',
            source: existing ? `${existing.source} + acl` : 'acl',
            access_level: a.access_level,
          });
        }
      });
      (managed || []).forEach((p: any) => {
        const existing = projectMap.get(p.id);
        projectMap.set(p.id, {
          name: p.project_name,
          status: p.status,
          source: existing ? `${existing.source} + manager` : 'manager',
          access_level: existing?.access_level || 'manage',
        });
      });

      return Array.from(projectMap.entries()).map(([id, data]) => ({ id, ...data }));
    },
    enabled: !!selectedUserId,
  });

  // Resolve module permissions for selected role
  const getModulePermission = (moduleKey: string) => {
    if (!selectedRoleKey) return null;
    return moduleAccess.find(m => m.role_key === selectedRoleKey && m.module_key === moduleKey);
  };

  const isAdmin = ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(selectedRoleKey || '');

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Eye className="h-4.5 w-4.5" />
          Access Simulation
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Select a user to preview their exact access permissions, visible modules, and accessible projects.
        </p>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Select a user to simulate..." />
            </SelectTrigger>
            <SelectContent>
              {activeUsers.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.full_name} — {u.role}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedUser && (
          <div className="space-y-4">
            {/* User Info */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <Shield className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">{selectedUser.full_name}</p>
                <p className="text-xs text-muted-foreground">{selectedUser.email}</p>
              </div>
              <Badge variant="outline" className="ml-auto">{selectedUser.role}</Badge>
              {isAdmin && <Badge className="bg-green-500/20 text-green-700 text-[10px]">Full Access</Badge>}
            </div>

            {/* Module Access */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Module Access</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Module</TableHead>
                    <TableHead className="text-xs text-center">View</TableHead>
                    <TableHead className="text-xs text-center">Create</TableHead>
                    <TableHead className="text-xs text-center">Edit</TableHead>
                    <TableHead className="text-xs text-center">Delete</TableHead>
                    <TableHead className="text-xs text-center">Approve</TableHead>
                    <TableHead className="text-xs text-center">Export</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MODULE_LIST.map(mod => {
                    const perm = getModulePermission(mod);
                    return (
                      <TableRow key={mod}>
                        <TableCell className="text-xs font-medium capitalize">{mod.replace(/_/g, ' ')}</TableCell>
                        {['can_view', 'can_create', 'can_edit', 'can_delete', 'can_approve', 'can_export'].map(key => (
                          <TableCell key={key} className="text-center">
                            {isAdmin || (perm && (perm as any)[key]) ? (
                              <Check className="h-3.5 w-3.5 text-green-500 mx-auto" />
                            ) : (
                              <X className="h-3.5 w-3.5 text-muted-foreground/30 mx-auto" />
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Accessible Projects */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Accessible Projects ({isAdmin ? 'All' : accessibleProjects.length})</h3>
              {isAdmin ? (
                <p className="text-xs text-muted-foreground">Admin roles have access to all projects within the tenant.</p>
              ) : accessibleProjects.length === 0 ? (
                <p className="text-xs text-muted-foreground">No projects accessible.</p>
              ) : (
                <div className="space-y-1">
                  {accessibleProjects.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2 rounded bg-muted/30">
                      <span className="text-sm">{p.name}</span>
                      <div className="flex gap-1.5">
                        <Badge variant="outline" className="text-[9px]">{p.source}</Badge>
                        {p.access_level && <Badge variant="secondary" className="text-[9px]">{p.access_level}</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AccessSimulationPanel;
