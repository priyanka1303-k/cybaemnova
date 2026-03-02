import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useProjectAccessControl, useDeliveryAccessLogs, ProjectAccessLevel } from '@/hooks/useProjectAccessControl';
import { useProjectAssignments } from '@/hooks/useProjectAssignments';
import { useProjects } from '@/hooks/useProjects';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, UserPlus, Trash2, History, Lock, Users } from 'lucide-react';
import { format } from 'date-fns';

const ACCESS_LEVEL_COLORS: Record<ProjectAccessLevel, string> = {
  view: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  edit: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  manage: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
};

const ProjectAccessManagement: React.FC = () => {
  const { role } = useAuth();
  const { projects } = useProjects();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const canManage = ['admin', 'tenant_admin', 'founder'].includes(role || '');
  if (!canManage) return null;

  // Only show delivery-linked projects (those with deal_id)
  const deliveryProjects = projects.filter(p => p.deal_id);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="h-4.5 w-4.5" />
          Project Access Management
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select a delivery project..." />
            </SelectTrigger>
            <SelectContent>
              {deliveryProjects.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.project_name} — {p.client?.business_name || 'No client'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedProjectId && (
          <ProjectAccessDetail projectId={selectedProjectId} />
        )}
      </CardContent>
    </Card>
  );
};

const ProjectAccessDetail: React.FC<{ projectId: string }> = ({ projectId }) => {
  const { accessEntries, isLoading, grantAccess, revokeAccess, updateAccessLevel } = useProjectAccessControl(projectId);
  const { assignments } = useProjectAssignments(projectId);
  const { data: logs = [] } = useDeliveryAccessLogs(projectId);
  const { activeUsers } = useUsers();
  const { tenantId, user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newLevel, setNewLevel] = useState<ProjectAccessLevel>('view');

  const existingUserIds = new Set(accessEntries.map(e => e.user_id));
  const availableUsers = activeUsers.filter(u => !existingUserIds.has(u.id));

  const handleGrant = () => {
    if (!newUserId) return;
    grantAccess.mutate(
      { projectId, userId: newUserId, accessLevel: newLevel },
      { onSuccess: () => { setAddOpen(false); setNewUserId(''); } }
    );
  };

  return (
    <Tabs defaultValue="access">
      <TabsList className="h-8 mb-3">
        <TabsTrigger value="access" className="text-xs"><Users className="h-3.5 w-3.5 mr-1" />Access</TabsTrigger>
        <TabsTrigger value="team" className="text-xs"><Shield className="h-3.5 w-3.5 mr-1" />Assigned Team</TabsTrigger>
        <TabsTrigger value="audit" className="text-xs"><History className="h-3.5 w-3.5 mr-1" />Audit Log</TabsTrigger>
      </TabsList>

      <TabsContent value="access" className="mt-0">
        <div className="flex justify-between items-center mb-3">
          <p className="text-sm text-muted-foreground">{accessEntries.length} access entries</p>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                <UserPlus className="h-3.5 w-3.5 mr-1" />Grant Access
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Grant Project Access</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Select value={newUserId} onValueChange={setNewUserId}>
                  <SelectTrigger><SelectValue placeholder="Select user..." /></SelectTrigger>
                  <SelectContent>
                    {availableUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.full_name} ({u.role})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={newLevel} onValueChange={(v) => setNewLevel(v as ProjectAccessLevel)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="view">View</SelectItem>
                    <SelectItem value="edit">Edit</SelectItem>
                    <SelectItem value="manage">Manage</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleGrant} disabled={!newUserId || grantAccess.isPending} className="w-full">
                  Grant Access
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-xs text-muted-foreground">Loading...</p>
        ) : accessEntries.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No explicit access entries. Only assigned users and admins can see this project.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Access Level</TableHead>
                <TableHead className="text-xs">Granted</TableHead>
                <TableHead className="text-xs w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accessEntries.map(entry => (
                <TableRow key={entry.id}>
                  <TableCell className="text-sm">{entry.profile?.full_name}</TableCell>
                  <TableCell>
                    <Select
                      value={entry.access_level}
                      onValueChange={(v) => updateAccessLevel.mutate({
                        id: entry.id,
                        accessLevel: v as ProjectAccessLevel,
                        projectId,
                        userId: entry.user_id,
                      })}
                    >
                      <SelectTrigger className="h-7 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="view">View</SelectItem>
                        <SelectItem value="edit">Edit</SelectItem>
                        <SelectItem value="manage">Manage</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(entry.granted_at), 'dd MMM yyyy')}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive"
                      onClick={() => revokeAccess.mutate({ projectId, userId: entry.user_id })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TabsContent>

      <TabsContent value="team" className="mt-0">
        {assignments.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No team members assigned.</p>
        ) : (
          <div className="space-y-2">
            {assignments.map(a => (
              <div key={a.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <span className="text-sm">{a.profile?.full_name || 'Unknown'}</span>
                <Badge variant="outline" className="text-[10px]">Assigned</Badge>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="audit" className="mt-0">
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No audit logs.</p>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {logs.map(log => (
              <div key={log.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30 text-xs">
                <History className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium">
                    {log.performer_profile?.full_name || 'System'}{' '}
                    <span className="text-muted-foreground font-normal">{log.action_type.replace(/_/g, ' ')}</span>
                    {log.target_profile && <> → {log.target_profile.full_name}</>}
                  </p>
                  {log.details && <p className="text-muted-foreground">{log.details}</p>}
                  <p className="text-muted-foreground/70">{format(new Date(log.created_at), 'dd MMM yyyy HH:mm')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
};

export default ProjectAccessManagement;
