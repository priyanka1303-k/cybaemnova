import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useAccessControl, CustomRole } from '@/hooks/useAccessControl';
import { useRoleGovernance } from '@/hooks/useRoleGovernance';
import { useEnhancedUsers } from '@/hooks/useEnhancedUsers';
import { Plus, Shield, Key, Eye, Users, Loader2, Trash2, AlertTriangle, FileText, Clock, Grid3X3, UserCog, Edit, UserMinus, ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import RoleTemplatesSection from './RoleTemplatesSection';
import TemporaryRoleSection from './TemporaryRoleSection';
import PermissionMatrixSection from './PermissionMatrixSection';
import UserLifecycleSection from './UserLifecycleSection';
import { toast } from '@/hooks/use-toast';

const ROLE_TYPES = [
  { value: 'founder', label: 'Founder' },
  { value: 'manager', label: 'Manager' },
  { value: 'executive', label: 'Executive' },
  { value: 'support', label: 'Support' },
  { value: 'client', label: 'Client' },
];

// Permission validation rules
const PERMISSION_RULES = [
  { required: 'can_delete', dependent: 'can_view', message: 'Delete requires View permission' },
  { required: 'can_edit', dependent: 'can_view', message: 'Edit requires View permission' },
  { required: 'can_create', dependent: 'can_view', message: 'Create requires View permission' },
  { required: 'can_approve', dependent: 'can_view', message: 'Approve requires View permission' },
  { required: 'can_approve', dependent: 'can_edit', message: 'Approve requires Edit permission' },
  { required: 'can_export', dependent: 'can_view', message: 'Export requires View permission' },
];

export const AccessControlTab: React.FC = () => {
  const {
    roles,
    activeRoles,
    moduleAccess,
    featurePermissions,
    fieldVisibility,
    isLoading,
    createRole,
    updateRole,
    deleteRole,
    checkRoleAssignment,
    updateModuleAccess,
    updateFeaturePermission,
    updateFieldVisibility,
    getRoleModuleAccess,
    getRoleFeaturePermissions,
    getRoleFieldVisibility,
  } = useAccessControl();

  const { auditLogs } = useRoleGovernance();
  const { users, updateUser } = useEnhancedUsers();

  const [mainTab, setMainTab] = useState('roles');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [newRoleDialogOpen, setNewRoleDialogOpen] = useState(false);
  const [editRoleDialogOpen, setEditRoleDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<CustomRole | null>(null);
  const [assignedUsers, setAssignedUsers] = useState<{ count: number; userNames: string[] }>({ count: 0, userNames: [] });
  const [reassignTargetRole, setReassignTargetRole] = useState<string>('');
  const [permissionErrors, setPermissionErrors] = useState<string[]>([]);
  
  const [newRole, setNewRole] = useState({
    role_key: '',
    role_name: '',
    description: '',
    role_type: 'executive' as const,
  });

  const [editRole, setEditRole] = useState<CustomRole | null>(null);

  const selectedRole = roles.find(r => r.id === selectedRoleId);

  // Validate permissions before update
  const validatePermission = (featureId: string, permissionKey: string, newValue: boolean): boolean => {
    const feature = featurePermissions.find(f => f.id === featureId);
    if (!feature) return true;

    const currentPermissions = {
      can_view: feature.can_view,
      can_create: feature.can_create,
      can_edit: feature.can_edit,
      can_delete: feature.can_delete,
      can_approve: feature.can_approve,
      can_export: feature.can_export,
      [permissionKey]: newValue,
    };

    const errors: string[] = [];
    for (const rule of PERMISSION_RULES) {
      if (currentPermissions[rule.required] && !currentPermissions[rule.dependent]) {
        errors.push(rule.message);
      }
    }

    if (errors.length > 0) {
      setPermissionErrors(errors);
      toast({
        title: 'Permission Conflict',
        description: errors[0],
        variant: 'destructive',
      });
      return false;
    }

    setPermissionErrors([]);
    return true;
  };

  const handlePermissionChange = (featureId: string, permissionKey: string, newValue: boolean) => {
    // Validate first
    if (!validatePermission(featureId, permissionKey, newValue)) {
      return;
    }

    // If disabling view, also disable dependent permissions
    if (permissionKey === 'can_view' && !newValue) {
      updateFeaturePermission.mutate({
        id: featureId,
        can_view: false,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
        can_export: false,
      });
    } else {
      updateFeaturePermission.mutate({ id: featureId, [permissionKey]: newValue });
    }
  };

  const handleCreateRole = async () => {
    await createRole.mutateAsync(newRole);
    setNewRoleDialogOpen(false);
    setNewRole({ role_key: '', role_name: '', description: '', role_type: 'executive' });
  };

  const handleUpdateRole = async () => {
    if (!editRole) return;
    await updateRole.mutateAsync({
      id: editRole.id,
      role_name: editRole.role_name,
      description: editRole.description,
      role_type: editRole.role_type,
    });
    setEditRoleDialogOpen(false);
    setEditRole(null);
  };

  const openDeleteDialog = async (role: CustomRole) => {
    setRoleToDelete(role);
    
    // Check if role has assigned users
    try {
      const assignment = await checkRoleAssignment(role.role_key);
      setAssignedUsers(assignment);
    } catch (error) {
      setAssignedUsers({ count: 0, userNames: [] });
    }
    
    setDeleteDialogOpen(true);
  };

  const handleDeleteRole = async () => {
    if (!roleToDelete) return;
    
    if (assignedUsers.count > 0) {
      toast({
        title: 'Cannot Delete Role',
        description: `This role is assigned to ${assignedUsers.count} user(s). Please reassign them first.`,
        variant: 'destructive',
      });
      return;
    }
    
    await deleteRole.mutateAsync(roleToDelete.id);
    setDeleteDialogOpen(false);
    setRoleToDelete(null);
    setAssignedUsers({ count: 0, userNames: [] });
    if (selectedRoleId === roleToDelete.id) {
      setSelectedRoleId('');
    }
  };

  const openReassignDialog = () => {
    setReassignDialogOpen(true);
    setReassignTargetRole('');
  };

  const handleReassignUsers = async () => {
    if (!roleToDelete || !reassignTargetRole) return;

    // Get users with the role to delete
    const usersToReassign = users.filter(u => u.role === roleToDelete.role_key);
    
    // Update each user's role
    for (const user of usersToReassign) {
      await updateUser.mutateAsync({
        id: user.id,
        role: reassignTargetRole,
      });
    }

    toast({
      title: 'Users Reassigned',
      description: `${usersToReassign.length} user(s) have been reassigned to the new role.`,
    });

    setReassignDialogOpen(false);
    setAssignedUsers({ count: 0, userNames: [] });
    
    // Now delete the role
    await deleteRole.mutateAsync(roleToDelete.id);
    setDeleteDialogOpen(false);
    setRoleToDelete(null);
    if (selectedRoleId === roleToDelete.id) {
      setSelectedRoleId('');
    }
  };

  const openEditDialog = (role: CustomRole) => {
    setEditRole({ ...role });
    setEditRoleDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Governance Tabs */}
      <Tabs value={mainTab} onValueChange={setMainTab} className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="roles" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Role Management
            </TabsTrigger>
            <TabsTrigger value="templates" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="temporary" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Temporary Roles
            </TabsTrigger>
            <TabsTrigger value="matrix" className="flex items-center gap-2">
              <Grid3X3 className="h-4 w-4" />
              Permission Matrix
            </TabsTrigger>
            <TabsTrigger value="lifecycle" className="flex items-center gap-2">
              <UserCog className="h-4 w-4" />
              User Lifecycle
            </TabsTrigger>
          </TabsList>

          {mainTab === 'roles' && (
            <Dialog open={newRoleDialogOpen} onOpenChange={setNewRoleDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Role
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Role</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Role Key *</Label>
                      <Input
                        value={newRole.role_key}
                        onChange={(e) => setNewRole({ ...newRole, role_key: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                        placeholder="e.g. team_lead"
                      />
                      <p className="text-xs text-muted-foreground">Unique identifier (lowercase, no spaces)</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Role Name *</Label>
                      <Input
                        value={newRole.role_name}
                        onChange={(e) => setNewRole({ ...newRole, role_name: e.target.value })}
                        placeholder="e.g. Team Lead"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={newRole.description}
                      onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                      placeholder="Role description and responsibilities"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role Type *</Label>
                    <Select
                      value={newRole.role_type}
                      onValueChange={(val: any) => setNewRole({ ...newRole, role_type: val })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setNewRoleDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateRole} 
                    disabled={createRole.isPending || !newRole.role_key || !newRole.role_name}
                  >
                    {createRole.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Create Role
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Role Management Tab */}
        <TabsContent value="roles" className="space-y-6">
          {/* Delete Role Confirmation Dialog */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent className="max-w-lg">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Delete Role: {roleToDelete?.role_name}
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-4">
                    {roleToDelete?.is_system_role ? (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                        <p className="text-destructive font-medium">
                          System roles cannot be deleted. They are required for core system functionality.
                        </p>
                      </div>
                    ) : assignedUsers.count > 0 ? (
                      <>
                        <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                          <p className="text-yellow-800 font-medium">
                            This role is assigned to {assignedUsers.count} user(s):
                          </p>
                          <ul className="mt-2 text-sm text-yellow-700">
                            {assignedUsers.userNames.slice(0, 5).map((name, i) => (
                              <li key={i}>• {name}</li>
                            ))}
                            {assignedUsers.count > 5 && (
                              <li>• ...and {assignedUsers.count - 5} more</li>
                            )}
                          </ul>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          You must unassign or reassign these users before deleting this role.
                        </p>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={openReassignDialog}>
                            <ArrowRight className="h-4 w-4 mr-2" />
                            Reassign Users
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p>Are you sure you want to delete this role? This action will:</p>
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          <li>Hide the role from all assignment dropdowns</li>
                          <li>Preserve historical data for audit purposes</li>
                          <li>Block the role from being used for new assignments</li>
                        </ul>
                      </>
                    )}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                {!roleToDelete?.is_system_role && assignedUsers.count === 0 && (
                  <AlertDialogAction
                    onClick={handleDeleteRole}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {deleteRole.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Delete Role
                  </AlertDialogAction>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Reassign Users Dialog */}
          <Dialog open={reassignDialogOpen} onOpenChange={setReassignDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reassign Users to Another Role</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-muted/50 border">
                  <p className="text-sm">
                    <strong>{assignedUsers.count}</strong> user(s) will be reassigned from <Badge variant="outline">{roleToDelete?.role_name}</Badge>
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Target Role *</Label>
                  <Select value={reassignTargetRole} onValueChange={setReassignTargetRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select new role for users" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeRoles
                        .filter(r => r.id !== roleToDelete?.id)
                        .map((role) => (
                          <SelectItem key={role.id} value={role.role_key}>
                            {role.role_name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                  <p className="text-sm text-yellow-800">
                    <strong>Warning:</strong> Users will immediately receive the permissions of the new role.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setReassignDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleReassignUsers} 
                  disabled={!reassignTargetRole || updateUser.isPending}
                >
                  {updateUser.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Reassign & Delete Role
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Edit Role Dialog */}
          <Dialog open={editRoleDialogOpen} onOpenChange={setEditRoleDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Role</DialogTitle>
              </DialogHeader>
              {editRole && (
                <div className="space-y-4">
                  {editRole.is_system_role && (
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                      <p className="text-sm text-blue-800">
                        <strong>Note:</strong> This is a system role. You can update the name and description, but the role key cannot be changed.
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Role Key</Label>
                    <Input value={editRole.role_key} disabled className="bg-muted" />
                    <p className="text-xs text-muted-foreground">Role key cannot be changed after creation</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Role Name *</Label>
                    <Input
                      value={editRole.role_name}
                      onChange={(e) => setEditRole({ ...editRole, role_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={editRole.description || ''}
                      onChange={(e) => setEditRole({ ...editRole, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role Type</Label>
                    <Select
                      value={editRole.role_type}
                      onValueChange={(val: any) => setEditRole({ ...editRole, role_type: val })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditRoleDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateRole} disabled={updateRole.isPending}>
                  {updateRole.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Role Selection Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Manage Roles
              </CardTitle>
              <CardDescription>
                Select a role to configure permissions, edit, or delete unused roles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Active Roles */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Active Roles ({activeRoles.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {activeRoles.map((role) => (
                      <div key={role.id} className="flex items-center gap-1">
                        <Button
                          variant={selectedRoleId === role.id ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSelectedRoleId(role.id)}
                        >
                          {role.role_name}
                          {role.is_system_role && (
                            <Badge variant="secondary" className="ml-2 text-xs">System</Badge>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-primary"
                          onClick={() => openEditDialog(role)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        {!role.is_system_role && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => openDeleteDialog(role)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Inactive/Deleted Roles */}
                {roles.filter(r => !r.is_active).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">
                      Deleted Roles ({roles.filter(r => !r.is_active).length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {roles.filter(r => !r.is_active).map((role) => (
                        <Badge key={role.id} variant="outline" className="opacity-50">
                          {role.role_name} (deleted)
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Permission Errors Alert */}
          {permissionErrors.length > 0 && (
            <Card className="border-destructive">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-destructive mt-0.5" />
                  <div>
                    <p className="font-medium text-destructive">Permission Validation Errors</p>
                    <ul className="mt-1 text-sm text-muted-foreground">
                      {permissionErrors.map((error, i) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {selectedRole && (
            <Tabs defaultValue="modules" className="space-y-4">
              <TabsList>
                <TabsTrigger value="modules" className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Module Access
                </TabsTrigger>
                <TabsTrigger value="features" className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  Feature Permissions
                </TabsTrigger>
                <TabsTrigger value="fields" className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Field Visibility
                </TabsTrigger>
              </TabsList>

              {/* Module Access Tab */}
              <TabsContent value="modules">
                <Card>
                  <CardHeader>
                    <CardTitle>Module Access for {selectedRole.role_name}</CardTitle>
                    <CardDescription>
                      Enable or disable access to system modules. Changes apply immediately system-wide.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {getRoleModuleAccess(selectedRole?.role_key || '').map((module) => (
                        <div
                          key={module.id}
                          className={`flex items-center justify-between p-3 border rounded-lg transition-colors ${
                            module.can_view ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                          }`}
                        >
                          <span className="font-medium text-sm capitalize">{module.module_key.replace(/_/g, ' ')}</span>
                          <Switch
                            checked={module.can_view}
                            onCheckedChange={(checked) =>
                              updateModuleAccess.mutate({ id: module.id, has_access: checked })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Feature Permissions Tab */}
              <TabsContent value="features">
                <Card>
                  <CardHeader>
                    <CardTitle>Feature Permissions for {selectedRole.role_name}</CardTitle>
                    <CardDescription>
                      Configure CRUD and special permissions per feature. Permissions are validated for consistency.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Feature</TableHead>
                          <TableHead className="text-center">View</TableHead>
                          <TableHead className="text-center">Create</TableHead>
                          <TableHead className="text-center">Edit</TableHead>
                          <TableHead className="text-center">Delete</TableHead>
                          <TableHead className="text-center">Approve</TableHead>
                          <TableHead className="text-center">Export</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getRoleFeaturePermissions(selectedRoleId).map((feature) => (
                          <TableRow key={feature.id}>
                            <TableCell className="font-medium">{feature.feature_name}</TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_view}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_view', !!checked)
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_create}
                                disabled={!feature.can_view}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_create', !!checked)
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_edit}
                                disabled={!feature.can_view}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_edit', !!checked)
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_delete}
                                disabled={!feature.can_view}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_delete', !!checked)
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_approve}
                                disabled={!feature.can_view || !feature.can_edit}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_approve', !!checked)
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={feature.can_export}
                                disabled={!feature.can_view}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(feature.id, 'can_export', !!checked)
                                }
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="mt-4 p-3 rounded-lg bg-muted/50 border">
                      <p className="text-sm text-muted-foreground">
                        <strong>Validation Rules:</strong> Create/Edit/Delete/Approve/Export require View permission. 
                        Approve requires Edit permission.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Field Visibility Tab */}
              <TabsContent value="fields">
                <Card>
                  <CardHeader>
                    <CardTitle>Field Visibility for {selectedRole.role_name}</CardTitle>
                    <CardDescription>
                      Control which fields are visible and editable for this role
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Entity</TableHead>
                          <TableHead>Field</TableHead>
                          <TableHead className="text-center">Visible</TableHead>
                          <TableHead className="text-center">Editable</TableHead>
                          <TableHead className="text-center">Hidden</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getRoleFieldVisibility(selectedRoleId).map((field) => (
                          <TableRow key={field.id}>
                            <TableCell className="capitalize">{field.entity_type}</TableCell>
                            <TableCell className="font-medium">{field.field_label}</TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={field.is_visible}
                                onCheckedChange={(checked) =>
                                  updateFieldVisibility.mutate({ id: field.id, is_visible: !!checked })
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={field.is_editable}
                                disabled={!field.is_visible}
                                onCheckedChange={(checked) =>
                                  updateFieldVisibility.mutate({ id: field.id, is_editable: !!checked })
                                }
                              />
                            </TableCell>
                            <TableCell className="text-center">
                              <Checkbox
                                checked={field.is_hidden}
                                onCheckedChange={(checked) =>
                                  updateFieldVisibility.mutate({ id: field.id, is_hidden: !!checked })
                                }
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                        {getRoleFieldVisibility(selectedRoleId).length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                              No field visibility rules configured for this role
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          <RoleTemplatesSection />
        </TabsContent>

        {/* Temporary Roles Tab */}
        <TabsContent value="temporary">
          <TemporaryRoleSection />
        </TabsContent>

        {/* Permission Matrix Tab */}
        <TabsContent value="matrix">
          <PermissionMatrixSection />
        </TabsContent>

        {/* User Lifecycle Tab */}
        <TabsContent value="lifecycle">
          <UserLifecycleSection />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AccessControlTab;
