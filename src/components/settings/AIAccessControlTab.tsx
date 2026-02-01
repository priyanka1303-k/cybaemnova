import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Brain, 
  Target, 
  Users, 
  Shield, 
  Zap,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  User,
  Building2,
} from 'lucide-react';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useUsers } from '@/hooks/useUsers';
import { format } from 'date-fns';

const AIAccessControlTab: React.FC = () => {
  const {
    roleAccess,
    teamAccess,
    userAccess,
    usageLimits,
    accessAudit,
    isLoading,
    updateRoleAccess,
    updateTeamAccess,
    updateUserAccess,
    updateUsageLimit,
    createRoleUsageLimit,
  } = useAIAccessControl();

  const { activeRoles } = useAccessControl();
  const { users } = useUsers();
  // Note: Team-level access is optional and depends on teams table being configured
  const teams: { id: string; name: string }[] = []; // Will be populated when teams table exists

  const [selectedUser, setSelectedUser] = useState<string>('');
  const [accessReason, setAccessReason] = useState('');
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [userAccessConfig, setUserAccessConfig] = useState({
    aiProspecting: false,
    aiResearch: false,
  });

  const handleRoleAccessChange = (roleKey: string, field: 'prospecting' | 'research', value: boolean) => {
    const existing = roleAccess.find(ra => ra.role_key === roleKey);
    updateRoleAccess.mutate({
      roleKey,
      aiProspectingEnabled: field === 'prospecting' ? value : (existing?.ai_prospecting_enabled ?? false),
      aiResearchEnabled: field === 'research' ? value : (existing?.ai_research_enabled ?? false),
    });
  };

  const handleTeamAccessChange = (teamId: string, field: 'prospecting' | 'research', value: boolean) => {
    const existing = teamAccess.find(ta => ta.team_id === teamId);
    updateTeamAccess.mutate({
      teamId,
      aiProspectingEnabled: field === 'prospecting' ? value : (existing?.ai_prospecting_enabled ?? false),
      aiResearchEnabled: field === 'research' ? value : (existing?.ai_research_enabled ?? false),
    });
  };

  const handleAssignUserAccess = () => {
    if (!selectedUser) return;
    
    updateUserAccess.mutate({
      userId: selectedUser,
      aiProspectingEnabled: userAccessConfig.aiProspecting,
      aiResearchEnabled: userAccessConfig.aiResearch,
      reason: accessReason,
    });
    
    setShowUserDialog(false);
    setSelectedUser('');
    setAccessReason('');
    setUserAccessConfig({ aiProspecting: false, aiResearch: false });
  };

  const handleRevokeUserAccess = (userId: string) => {
    updateUserAccess.mutate({
      userId,
      aiProspectingEnabled: null,
      aiResearchEnabled: null,
      reason: 'Access revoked by admin',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            AI Access Control
          </CardTitle>
          <CardDescription>
            Manage AI Prospecting and AI Research access by role, team, or individual user.
            Changes apply immediately upon save.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-4 rounded-lg border bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
              <Target className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900 dark:text-blue-100">AI Prospecting</h4>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Auto company discovery, intent detection, lead scoring, HOT/WARM/COLD classification
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg border bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
              <Brain className="h-5 w-5 text-purple-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-purple-900 dark:text-purple-100">AI Research</h4>
                <p className="text-sm text-purple-700 dark:text-purple-300">
                  Company research, intent explanation, AI summaries, pitch & message generation
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="roles" className="space-y-4">
        <TabsList className="grid grid-cols-4 w-full max-w-lg">
          <TabsTrigger value="roles" className="flex items-center gap-1">
            <Shield className="h-4 w-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="teams" className="flex items-center gap-1">
            <Building2 className="h-4 w-4" />
            Teams
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-1">
            <User className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-1">
            <FileText className="h-4 w-4" />
            Audit
          </TabsTrigger>
        </TabsList>

        {/* Role-Level Access */}
        <TabsContent value="roles">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Role-Level AI Access</CardTitle>
              <CardDescription>
                Enable or disable AI features for each role. Users inherit access from their assigned role.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-center">AI Prospecting</TableHead>
                    <TableHead className="text-center">AI Research</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeRoles.map((role) => {
                    const config = roleAccess.find(ra => ra.role_key === role.role_key);
                    const hasAnyAccess = config?.ai_prospecting_enabled || config?.ai_research_enabled;
                    
                    return (
                      <TableRow key={role.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{role.role_name}</span>
                            {role.is_system_role && (
                              <Badge variant="secondary" className="text-xs">System</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Switch
                            checked={config?.ai_prospecting_enabled ?? false}
                            onCheckedChange={(checked) => handleRoleAccessChange(role.role_key, 'prospecting', checked)}
                            disabled={role.role_key === 'admin'}
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Switch
                            checked={config?.ai_research_enabled ?? false}
                            onCheckedChange={(checked) => handleRoleAccessChange(role.role_key, 'research', checked)}
                            disabled={role.role_key === 'admin'}
                          />
                        </TableCell>
                        <TableCell>
                          {role.role_key === 'admin' ? (
                            <Badge className="bg-green-100 text-green-700">Always Enabled</Badge>
                          ) : hasAnyAccess ? (
                            <Badge className="bg-green-100 text-green-700">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Enabled
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <XCircle className="h-3 w-3 mr-1" />
                              Disabled
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team-Level Access */}
        <TabsContent value="teams">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team-Level AI Access</CardTitle>
              <CardDescription>
                Grant AI access to entire teams. Team access can override role-level restrictions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {teams && teams.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Team</TableHead>
                      <TableHead className="text-center">AI Prospecting</TableHead>
                      <TableHead className="text-center">AI Research</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teams.map((team) => {
                      const config = teamAccess.find(ta => ta.team_id === team.id);
                      
                      return (
                        <TableRow key={team.id}>
                          <TableCell className="font-medium">{team.name}</TableCell>
                          <TableCell className="text-center">
                            <Switch
                              checked={config?.ai_prospecting_enabled ?? false}
                              onCheckedChange={(checked) => handleTeamAccessChange(team.id, 'prospecting', checked)}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <Switch
                              checked={config?.ai_research_enabled ?? false}
                              onCheckedChange={(checked) => handleTeamAccessChange(team.id, 'research', checked)}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No teams configured yet.</p>
                  <p className="text-sm">Create teams in User Management to enable team-level AI access.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* User-Level Access */}
        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">User-Level AI Access</CardTitle>
                <CardDescription>
                  Override role/team access for specific users. User-level settings have highest priority.
                </CardDescription>
              </div>
              <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Zap className="h-4 w-4 mr-2" />
                    Assign AI Access
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign AI Access to User</DialogTitle>
                    <DialogDescription>
                      Grant or deny AI access for a specific user. This overrides role and team settings.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Select User</Label>
                      <Select value={selectedUser} onValueChange={setSelectedUser}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a user..." />
                        </SelectTrigger>
                        <SelectContent>
                          {users?.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.full_name || user.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-3">
                      <Label>Access Permissions</Label>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-blue-600" />
                          <span>AI Prospecting</span>
                        </div>
                        <Switch
                          checked={userAccessConfig.aiProspecting}
                          onCheckedChange={(checked) => setUserAccessConfig(prev => ({ ...prev, aiProspecting: checked }))}
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-2">
                          <Brain className="h-4 w-4 text-purple-600" />
                          <span>AI Research</span>
                        </div>
                        <Switch
                          checked={userAccessConfig.aiResearch}
                          onCheckedChange={(checked) => setUserAccessConfig(prev => ({ ...prev, aiResearch: checked }))}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Reason (Optional)</Label>
                      <Textarea
                        placeholder="Reason for granting access..."
                        value={accessReason}
                        onChange={(e) => setAccessReason(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
                    <Button onClick={handleAssignUserAccess} disabled={!selectedUser}>
                      Assign Access
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {userAccess.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead className="text-center">AI Prospecting</TableHead>
                      <TableHead className="text-center">AI Research</TableHead>
                      <TableHead>Assigned</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userAccess.map((access) => {
                      const user = users?.find(u => u.id === access.user_id);
                      
                      return (
                        <TableRow key={access.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{user?.full_name || 'Unknown User'}</p>
                              <p className="text-xs text-muted-foreground">{user?.email}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {access.ai_prospecting_enabled === true ? (
                              <CheckCircle className="h-5 w-5 text-green-600 mx-auto" />
                            ) : access.ai_prospecting_enabled === false ? (
                              <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {access.ai_research_enabled === true ? (
                              <CheckCircle className="h-5 w-5 text-green-600 mx-auto" />
                            ) : access.ai_research_enabled === false ? (
                              <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {access.assigned_at && (
                              <div className="text-xs text-muted-foreground">
                                {format(new Date(access.assigned_at), 'dd MMM yyyy')}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleRevokeUserAccess(access.user_id)}
                            >
                              Revoke
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No user-level overrides configured.</p>
                  <p className="text-sm">Click "Assign AI Access" to grant or deny access for specific users.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Log */}
        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">AI Access Audit Log</CardTitle>
              <CardDescription>
                Track all changes to AI access permissions for governance and compliance.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                {accessAudit.length > 0 ? (
                  <div className="space-y-3">
                    {accessAudit.map((log: any) => (
                      <div key={log.id} className="flex items-start gap-3 p-3 border rounded-lg">
                        <div className={`p-2 rounded-full ${
                          log.action_type.includes('granted') || log.action_type.includes('changed') 
                            ? 'bg-green-100' 
                            : 'bg-red-100'
                        }`}>
                          {log.action_type.includes('granted') || log.action_type.includes('changed') ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="capitalize">
                              {log.action_type.replace(/_/g, ' ')}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(log.created_at), 'dd MMM yyyy HH:mm')}
                            </span>
                          </div>
                          <p className="text-sm mt-1">
                            {log.target_type === 'role' && `Role: ${log.target_role_key}`}
                            {log.target_type === 'user' && `User ID: ${log.target_id}`}
                          </p>
                          {log.reason && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Reason: {log.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No audit logs yet.</p>
                    <p className="text-sm">Changes to AI access will be logged here.</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Usage Limits Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            AI Usage Limits
          </CardTitle>
          <CardDescription>
            Configure daily and monthly AI request limits per role. Priority access allows bypass for HOT leads.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead className="text-center">Daily Limit</TableHead>
                <TableHead className="text-center">Monthly Limit</TableHead>
                <TableHead className="text-center">HOT Lead Priority</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeRoles
                .filter(role => role.role_key !== 'admin' && role.role_key !== 'client')
                .map((role) => {
                  const limit = usageLimits.find(ul => ul.role_key === role.role_key && ul.limit_type === 'role');
                  
                  return (
                    <TableRow key={role.id}>
                      <TableCell className="font-medium">{role.role_name}</TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          className="w-20 text-center mx-auto"
                          defaultValue={limit?.daily_ai_requests || 50}
                          min={1}
                          max={1000}
                          onBlur={(e) => {
                            if (limit) {
                              updateUsageLimit.mutate({
                                id: limit.id,
                                dailyLimit: parseInt(e.target.value) || 50,
                                monthlyLimit: limit.monthly_ai_credits,
                                priorityForHotLeads: limit.priority_for_hot_leads,
                              });
                            } else {
                              createRoleUsageLimit.mutate({
                                roleKey: role.role_key,
                                dailyLimit: parseInt(e.target.value) || 50,
                                monthlyLimit: 1000,
                                priorityForHotLeads: true,
                              });
                            }
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          className="w-24 text-center mx-auto"
                          defaultValue={limit?.monthly_ai_credits || 1000}
                          min={10}
                          max={100000}
                          onBlur={(e) => {
                            if (limit) {
                              updateUsageLimit.mutate({
                                id: limit.id,
                                dailyLimit: limit.daily_ai_requests,
                                monthlyLimit: parseInt(e.target.value) || 1000,
                                priorityForHotLeads: limit.priority_for_hot_leads,
                              });
                            }
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={limit?.priority_for_hot_leads ?? true}
                          onCheckedChange={(checked) => {
                            if (limit) {
                              updateUsageLimit.mutate({
                                id: limit.id,
                                dailyLimit: limit.daily_ai_requests,
                                monthlyLimit: limit.monthly_ai_credits,
                                priorityForHotLeads: checked,
                              });
                            }
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
          <p className="text-xs text-muted-foreground mt-4">
            * HOT Lead Priority allows users to bypass daily limits when working with high-priority leads.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIAccessControlTab;
