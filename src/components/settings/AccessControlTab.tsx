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
import { useAccessControl, CustomRole } from '@/hooks/useAccessControl';
import { Plus, Shield, Key, Eye, Users, Loader2, Trash2, AlertTriangle, FileText, Clock, Grid3X3, UserCog } from 'lucide-react';
import RoleTemplatesSection from './RoleTemplatesSection';
import TemporaryRoleSection from './TemporaryRoleSection';
import PermissionMatrixSection from './PermissionMatrixSection';
import UserLifecycleSection from './UserLifecycleSection';

const ROLE_TYPES = [
  { value: 'founder', label: 'Founder' },
  { value: 'manager', label: 'Manager' },
  { value: 'executive', label: 'Executive' },
  { value: 'support', label: 'Support' },
  { value: 'client', label: 'Client' },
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
    updateModuleAccess,
    updateFeaturePermission,
    updateFieldVisibility,
    getRoleModuleAccess,
    getRoleFeaturePermissions,
    getRoleFieldVisibility,
  } = useAccessControl();

  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [newRoleDialogOpen, setNewRoleDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<CustomRole | null>(null);
  const [newRole, setNewRole] = useState({
    role_key: '',
    role_name: '',
    description: '',
    role_type: 'executive' as const,
  });

  const selectedRole = roles.find(r => r.id === selectedRoleId);

  const handleCreateRole = async () => {
    await createRole.mutateAsync(newRole);
    setNewRoleDialogOpen(false);
    setNewRole({ role_key: '', role_name: '', description: '', role_type: 'executive' });
  };

  const handleDeleteRole = async () => {
    if (!roleToDelete) return;
    await deleteRole.mutateAsync(roleToDelete.id);
    setDeleteDialogOpen(false);
    setRoleToDelete(null);
    if (selectedRoleId === roleToDelete.id) {
      setSelectedRoleId('');
    }
  };

  const openDeleteDialog = (role: CustomRole) => {
    setRoleToDelete(role);
    setDeleteDialogOpen(true);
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
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Roles & Access Control</h3>
          <p className="text-sm text-muted-foreground">
            Configure roles, module access, and permissions
          </p>
        </div>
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
                  <Label>Role Key</Label>
                  <Input
                    value={newRole.role_key}
                    onChange={(e) => setNewRole({ ...newRole, role_key: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                    placeholder="e.g. team_lead"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role Name</Label>
                  <Input
                    value={newRole.role_name}
                    onChange={(e) => setNewRole({ ...newRole, role_name: e.target.value })}
                    placeholder="e.g. Team Lead"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  placeholder="Role description"
                />
              </div>
              <div className="space-y-2">
                <Label>Role Type</Label>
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
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setNewRoleDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateRole} disabled={createRole.isPending}>
                  {createRole.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Role
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Delete Role Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Role: {roleToDelete?.role_name}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {roleToDelete?.is_system_role ? (
                <span className="text-destructive font-medium">
                  System roles cannot be deleted. They are required for core system functionality.
                </span>
              ) : (
                <>
                  Are you sure you want to delete this role? This action will:
                  <ul className="list-disc pl-5 mt-2 space-y-1">
                    <li>Hide the role from all assignment dropdowns</li>
                    <li>Preserve historical data for audit purposes</li>
                    <li>Block the role from being used for new assignments</li>
                  </ul>
                  <p className="mt-3 font-medium">
                    Note: You cannot delete a role that is currently assigned to users.
                  </p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {!roleToDelete?.is_system_role && (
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

      {/* Role Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Manage Roles
          </CardTitle>
          <CardDescription>
            Select a role to configure permissions, or delete unused roles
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
                  Enable or disable access to system modules
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {getRoleModuleAccess(selectedRoleId).map((module) => (
                    <div
                      key={module.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <span className="font-medium text-sm">{module.module_name}</span>
                      <Switch
                        checked={module.has_access}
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
                  Configure CRUD and special permissions per feature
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
                              updateFeaturePermission.mutate({ id: feature.id, can_view: !!checked })
                            }
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={feature.can_create}
                            onCheckedChange={(checked) =>
                              updateFeaturePermission.mutate({ id: feature.id, can_create: !!checked })
                            }
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={feature.can_edit}
                            onCheckedChange={(checked) =>
                              updateFeaturePermission.mutate({ id: feature.id, can_edit: !!checked })
                            }
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={feature.can_delete}
                            onCheckedChange={(checked) =>
                              updateFeaturePermission.mutate({ id: feature.id, can_delete: !!checked })
                            }
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={feature.can_approve}
                            onCheckedChange={(checked) =>
                              updateFeaturePermission.mutate({ id: feature.id, can_approve: !!checked })
                            }
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Checkbox
                            checked={feature.can_export}
                            onCheckedChange={(checked) =>
                              updateFeaturePermission.mutate({ id: feature.id, can_export: !!checked })
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Field Visibility Tab */}
          <TabsContent value="fields">
            <Card>
              <CardHeader>
                <CardTitle>Field Visibility for {selectedRole.role_name}</CardTitle>
                <CardDescription>
                  Control which fields are visible and editable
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
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default AccessControlTab;
