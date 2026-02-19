import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAccessControl } from '@/hooks/useAccessControl';
import { Grid3X3, Check, X, Shield, Key, Eye, Loader2, Lock } from 'lucide-react';
import ModulePermissionMatrix from './ModulePermissionMatrix';

export const PermissionMatrixSection: React.FC = () => {
  const { 
    activeRoles, 
    moduleAccess, 
    featurePermissions, 
    fieldVisibility,
    isLoading 
  } = useAccessControl();

  // Dynamically extract unique modules from database
  const uniqueModules = useMemo(() => {
    const moduleMap = new Map<string, string>();
    moduleAccess.forEach(m => {
      if (!moduleMap.has(m.module_key)) {
        const label = m.module_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        moduleMap.set(m.module_key, label);
      }
    });
    return Array.from(moduleMap.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [moduleAccess]);

  // Dynamically extract unique features from database
  const uniqueFeatures = useMemo(() => {
    const featureMap = new Map<string, string>();
    featurePermissions.forEach(f => {
      if (!featureMap.has(f.feature_key)) {
        featureMap.set(f.feature_key, f.feature_name);
      }
    });
    return Array.from(featureMap.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [featurePermissions]);

  // Dynamically extract unique entity types and fields
  const fieldsByEntity = useMemo(() => {
    const entityMap = new Map<string, Map<string, string>>();
    fieldVisibility.forEach(f => {
      if (!entityMap.has(f.entity_type)) {
        entityMap.set(f.entity_type, new Map());
      }
      entityMap.get(f.entity_type)!.set(f.field_key, f.field_label);
    });
    return entityMap;
  }, [fieldVisibility]);

  const getRoleModuleStatus = (roleKey: string, moduleKey: string) => {
    const access = moduleAccess.find(m => m.role_key === roleKey && m.module_key === moduleKey);
    return access?.can_view ?? false;
  };

  const getRoleFeaturePermission = (roleId: string, featureKey: string) => {
    return featurePermissions.find(f => f.role_id === roleId && f.feature_key === featureKey);
  };

  const getRoleFieldVisibility = (roleId: string, entityType: string, fieldKey: string) => {
    return fieldVisibility.find(
      f => f.role_id === roleId && f.entity_type === entityType && f.field_key === fieldKey
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="granular" className="space-y-4">
        <TabsList>
          <TabsTrigger value="granular" className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Module Permissions
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Module Access ({uniqueModules.length})
          </TabsTrigger>
          <TabsTrigger value="features" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            Feature Permissions ({uniqueFeatures.length})
          </TabsTrigger>
          <TabsTrigger value="fields" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Field Visibility ({fieldsByEntity.size} entities)
          </TabsTrigger>
        </TabsList>

        {/* Granular Module Permission Matrix */}
        <TabsContent value="granular">
          <ModulePermissionMatrix />
        </TabsContent>

        {/* Module Access Matrix */}
        <TabsContent value="modules">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Grid3X3 className="h-5 w-5" />
                Module Access Matrix
              </CardTitle>
              <CardDescription>
                Visual overview of module access across all {activeRoles.length} roles ({uniqueModules.length} modules)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {uniqueModules.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No module access data configured. Create roles to see the matrix.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="sticky left-0 bg-background min-w-[150px] z-10">Role</TableHead>
                        {uniqueModules.map(([moduleKey, moduleName]) => (
                          <TableHead key={moduleKey} className="text-center min-w-[100px] text-xs">
                            <span className="capitalize">{moduleName}</span>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeRoles.map((role) => (
                        <TableRow key={role.id}>
                          <TableCell className="sticky left-0 bg-background font-medium z-10">
                            <div className="flex items-center gap-2">
                              {role.role_name}
                              {role.is_system_role && (
                                <Badge variant="secondary" className="text-xs">System</Badge>
                              )}
                            </div>
                          </TableCell>
                          {uniqueModules.map(([moduleKey]) => {
                            const hasAccess = getRoleModuleStatus(role.role_key, moduleKey);
                            return (
                              <TableCell key={moduleKey} className="text-center">
                                {hasAccess ? (
                                  <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100">
                                    <Check className="h-4 w-4 text-green-600" />
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100">
                                    <X className="h-4 w-4 text-gray-400" />
                                  </div>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Feature Permissions Matrix */}
        <TabsContent value="features">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Feature Permissions Matrix
              </CardTitle>
              <CardDescription>
                CRUD permissions overview across all roles ({uniqueFeatures.length} features)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {uniqueFeatures.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No feature permissions configured. Create roles to see the matrix.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="sticky left-0 bg-background min-w-[150px] z-10">Role</TableHead>
                        {uniqueFeatures.map(([featureKey, featureName]) => (
                          <TableHead key={featureKey} className="text-center min-w-[120px] text-xs">
                            <span>{featureName}</span>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeRoles.map((role) => (
                        <TableRow key={role.id}>
                          <TableCell className="sticky left-0 bg-background font-medium z-10">
                            <div className="flex items-center gap-2">
                              {role.role_name}
                              {role.is_system_role && (
                                <Badge variant="secondary" className="text-xs">System</Badge>
                              )}
                            </div>
                          </TableCell>
                          {uniqueFeatures.map(([featureKey]) => {
                            const perm = getRoleFeaturePermission(role.id, featureKey);
                            if (!perm) {
                              return (
                                <TableCell key={featureKey} className="text-center">
                                  <span className="text-xs text-muted-foreground">-</span>
                                </TableCell>
                              );
                            }
                            const permCount = [
                              perm.can_view,
                              perm.can_create,
                              perm.can_edit,
                              perm.can_delete,
                              perm.can_approve,
                              perm.can_export,
                            ].filter(Boolean).length;

                            return (
                              <TableCell key={featureKey} className="text-center">
                                <div className="flex flex-col items-center gap-1">
                                  {permCount === 6 ? (
                                    <Badge variant="default" className="text-xs bg-green-600">Full</Badge>
                                  ) : permCount === 0 ? (
                                    <Badge variant="secondary" className="text-xs">None</Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-xs">{permCount}/6</Badge>
                                  )}
                                  <div className="flex gap-0.5">
                                    {perm.can_view && <span className="text-[8px] text-green-600" title="View">V</span>}
                                    {perm.can_create && <span className="text-[8px] text-blue-600" title="Create">C</span>}
                                    {perm.can_edit && <span className="text-[8px] text-yellow-600" title="Edit">E</span>}
                                    {perm.can_delete && <span className="text-[8px] text-red-600" title="Delete">D</span>}
                                    {perm.can_approve && <span className="text-[8px] text-purple-600" title="Approve">A</span>}
                                    {perm.can_export && <span className="text-[8px] text-cyan-600" title="Export">X</span>}
                                  </div>
                                </div>
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t text-xs">
                <span className="font-medium">Legend:</span>
                <span className="text-green-600">V = View</span>
                <span className="text-blue-600">C = Create</span>
                <span className="text-yellow-600">E = Edit</span>
                <span className="text-red-600">D = Delete</span>
                <span className="text-purple-600">A = Approve</span>
                <span className="text-cyan-600">X = Export</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Field Visibility Matrix */}
        <TabsContent value="fields">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Field Visibility Matrix
              </CardTitle>
              <CardDescription>
                Field-level visibility controls by entity type
              </CardDescription>
            </CardHeader>
            <CardContent>
              {fieldsByEntity.size === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No field visibility rules configured. Create roles to see the matrix.
                </div>
              ) : (
                <div className="space-y-6">
                  {Array.from(fieldsByEntity.entries()).map(([entityType, fields]) => (
                    <div key={entityType}>
                      <h4 className="text-sm font-semibold mb-2 capitalize">{entityType} Fields</h4>
                      <div className="overflow-x-auto border rounded-lg">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="sticky left-0 bg-background min-w-[150px] z-10">Role</TableHead>
                              {Array.from(fields.entries()).map(([fieldKey, fieldLabel]) => (
                                <TableHead key={fieldKey} className="text-center min-w-[100px] text-xs">
                                  {fieldLabel}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activeRoles.map((role) => (
                              <TableRow key={role.id}>
                                <TableCell className="sticky left-0 bg-background font-medium z-10">
                                  {role.role_name}
                                </TableCell>
                                {Array.from(fields.entries()).map(([fieldKey]) => {
                                  const vis = getRoleFieldVisibility(role.id, entityType, fieldKey);
                                  if (!vis) {
                                    return (
                                      <TableCell key={fieldKey} className="text-center">
                                        <span className="text-xs text-muted-foreground">-</span>
                                      </TableCell>
                                    );
                                  }
                                  return (
                                    <TableCell key={fieldKey} className="text-center">
                                      <div className="flex flex-col items-center gap-0.5">
                                        {vis.is_hidden ? (
                                          <Badge variant="destructive" className="text-[10px]">Hidden</Badge>
                                        ) : vis.is_visible && vis.is_editable ? (
                                          <Badge variant="default" className="text-[10px] bg-green-600">Edit</Badge>
                                        ) : vis.is_visible ? (
                                          <Badge variant="secondary" className="text-[10px]">View</Badge>
                                        ) : (
                                          <Badge variant="outline" className="text-[10px]">Off</Badge>
                                        )}
                                      </div>
                                    </TableCell>
                                  );
                                })}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Summary Legend */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-sm font-medium">Matrix Legend:</span>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-100">
                <Check className="h-3 w-3 text-green-600" />
              </div>
              <span className="text-sm text-muted-foreground">Has Access</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-100">
                <X className="h-3 w-3 text-gray-400" />
              </div>
              <span className="text-sm text-muted-foreground">No Access</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="default" className="text-[10px] bg-green-600">Full</Badge>
              <span className="text-sm text-muted-foreground">All Permissions</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">Partial</Badge>
              <span className="text-sm text-muted-foreground">Some Permissions</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PermissionMatrixSection;
