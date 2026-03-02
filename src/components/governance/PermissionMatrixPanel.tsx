import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAccessControl, ModuleAccess } from '@/hooks/useAccessControl';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Shield, Check, X } from 'lucide-react';

const PERMISSION_KEYS = [
  { key: 'can_view', label: 'View' },
  { key: 'can_create', label: 'Create' },
  { key: 'can_edit', label: 'Edit' },
  { key: 'can_delete', label: 'Delete' },
  { key: 'can_approve', label: 'Approve' },
  { key: 'can_export', label: 'Export' },
  { key: 'can_bulk_update', label: 'Bulk' },
  { key: 'can_execute_ai', label: 'AI' },
] as const;

const PermissionMatrixPanel: React.FC = () => {
  const { roles, moduleAccess, isLoading } = useAccessControl();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const activeRoles = roles.filter(r => r.is_active);

  // Get unique modules
  const modules = Array.from(new Set(moduleAccess.map(m => m.module_key))).sort();

  const getAccess = (roleKey: string, moduleKey: string): ModuleAccess | undefined => {
    return moduleAccess.find(m => m.role_key === roleKey && m.module_key === moduleKey);
  };

  const togglePermission = async (accessEntry: ModuleAccess, permKey: string, currentValue: boolean) => {
    const updates: Record<string, any> = { [permKey]: !currentValue, updated_at: new Date().toISOString() };

    // Enforce dependency: edit requires view, delete requires edit, approve requires view
    if (permKey === 'can_view' && currentValue) {
      // Turning off view → turn off everything
      PERMISSION_KEYS.forEach(pk => { updates[pk.key] = false; });
    } else if (permKey !== 'can_view' && !currentValue) {
      // Turning on any permission → ensure view is on
      updates['can_view'] = true;
    }

    const { error } = await supabase
      .from('role_module_access')
      .update(updates)
      .eq('id', accessEntry.id);

    if (error) {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
      return;
    }

    // Audit log
    await supabase.from('permission_change_logs').insert({
      tenant_id: accessEntry.tenant_id,
      changed_by: user?.id,
      role_key: accessEntry.role_key,
      permission_type: 'module',
      entity_key: accessEntry.module_key,
      old_value: { [permKey]: currentValue },
      new_value: { [permKey]: !currentValue },
    });

    queryClient.invalidateQueries({ queryKey: ['role-module-access'] });
    toast({ title: 'Permission updated' });
  };

  if (isLoading) {
    return <Card><CardContent className="p-6 text-center text-muted-foreground">Loading permission matrix...</CardContent></Card>;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="h-4.5 w-4.5" />
          Permission Matrix
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Toggle permissions per role and module. Disabling "View" removes all permissions for that module.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="w-full">
          <div className="min-w-[900px]">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-xs font-semibold w-[140px] sticky left-0 bg-muted/50 z-10">Module</TableHead>
                  {activeRoles.map(role => (
                    <TableHead key={role.id} colSpan={PERMISSION_KEYS.length} className="text-xs text-center border-l">
                      <Badge variant="outline" className="text-[10px]">{role.role_name}</Badge>
                    </TableHead>
                  ))}
                </TableRow>
                <TableRow>
                  <TableHead className="text-[10px] sticky left-0 bg-background z-10" />
                  {activeRoles.map(role => (
                    PERMISSION_KEYS.map(pk => (
                      <TableHead key={`${role.id}-${pk.key}`} className="text-[9px] text-center px-1 w-[45px]">
                        {pk.label}
                      </TableHead>
                    ))
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {modules.map(moduleKey => (
                  <TableRow key={moduleKey} className="hover:bg-muted/30">
                    <TableCell className="text-xs font-medium capitalize sticky left-0 bg-background z-10">
                      {moduleKey.replace(/_/g, ' ')}
                    </TableCell>
                    {activeRoles.map(role => {
                      const access = getAccess(role.role_key, moduleKey);
                      return PERMISSION_KEYS.map(pk => (
                        <TableCell key={`${role.id}-${moduleKey}-${pk.key}`} className="text-center px-1">
                          {access ? (
                            <button
                              onClick={() => togglePermission(access, pk.key, (access as any)[pk.key])}
                              className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                                (access as any)[pk.key]
                                  ? 'bg-green-500/20 text-green-600 hover:bg-green-500/30'
                                  : 'bg-muted text-muted-foreground/40 hover:bg-muted/80'
                              }`}
                            >
                              {(access as any)[pk.key] ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                            </button>
                          ) : (
                            <span className="text-muted-foreground/30">—</span>
                          )}
                        </TableCell>
                      ));
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default PermissionMatrixPanel;
