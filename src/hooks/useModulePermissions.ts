import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface ModulePermission {
  id: string;
  role_id: string;
  module_key: string;
  module_label: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
  can_bulk_update: boolean;
  can_execute_ai: boolean;
}

const PERMISSION_FLAGS = [
  'can_view', 'can_create', 'can_edit', 'can_delete',
  'can_approve', 'can_export', 'can_bulk_update', 'can_execute_ai',
] as const;

export type PermissionFlag = typeof PERMISSION_FLAGS[number];

export const PERMISSION_LABELS: Record<PermissionFlag, string> = {
  can_view: 'View',
  can_create: 'Create',
  can_edit: 'Edit',
  can_delete: 'Delete',
  can_approve: 'Approve',
  can_export: 'Export',
  can_bulk_update: 'Bulk Update',
  can_execute_ai: 'AI Action',
};

export const useModulePermissions = () => {
  const [permissions, setPermissions] = useState<ModulePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchPermissions = useCallback(async () => {
    const { data, error } = await supabase
      .from('role_module_permissions')
      .select('*')
      .order('module_key');

    if (error) {
      toast({ title: 'Failed to load permissions', variant: 'destructive' });
      return;
    }
    setPermissions((data as unknown as ModulePermission[]) || []);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const togglePermission = useCallback(async (
    id: string, flag: PermissionFlag, value: boolean
  ) => {
    // Optimistic update
    setPermissions(prev =>
      prev.map(p => p.id === id ? { ...p, [flag]: value } : p)
    );

    const { error } = await supabase
      .from('role_module_permissions')
      .update({ [flag]: value, updated_at: new Date().toISOString() } as any)
      .eq('id', id);

    if (error) {
      toast({ title: 'Failed to update permission', variant: 'destructive' });
      await fetchPermissions();
    }
  }, [fetchPermissions, toast]);

  const bulkSetRole = useCallback(async (
    roleId: string, flag: PermissionFlag, value: boolean
  ) => {
    setPermissions(prev =>
      prev.map(p => p.role_id === roleId ? { ...p, [flag]: value } : p)
    );

    const { error } = await supabase
      .from('role_module_permissions')
      .update({ [flag]: value, updated_at: new Date().toISOString() } as any)
      .eq('role_id', roleId);

    if (error) {
      toast({ title: 'Bulk update failed', variant: 'destructive' });
      await fetchPermissions();
    }
  }, [fetchPermissions, toast]);

  const uniqueModules = useMemo(() => {
    const map = new Map<string, string>();
    permissions.forEach(p => {
      if (!map.has(p.module_key)) map.set(p.module_key, p.module_label);
    });
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [permissions]);

  const getPermission = useCallback((roleId: string, moduleKey: string) => {
    return permissions.find(p => p.role_id === roleId && p.module_key === moduleKey);
  }, [permissions]);

  return {
    permissions,
    loading,
    togglePermission,
    bulkSetRole,
    uniqueModules,
    getPermission,
    refetch: fetchPermissions,
    PERMISSION_FLAGS,
    PERMISSION_LABELS,
  };
};

/**
 * Lightweight hook for checking current user's permissions on a module.
 * Use this in components to guard features.
 */
export const useCurrentUserPermissions = () => {
  const { user, role, roles } = useAuth();
  const [permissions, setPermissions] = useState<ModulePermission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyPermissions = async () => {
      if (!user || !role) {
        setLoading(false);
        return;
      }

      // Collect all role keys (primary + secondary)
      const allRoleKeys = roles.length > 0 ? roles : (role ? [role] : []);
      
      if (allRoleKeys.length === 0) {
        setLoading(false);
        return;
      }

      // Get role IDs for all user roles from custom_roles
      const { data: roleData } = await supabase
        .from('custom_roles')
        .select('id, role_key')
        .in('role_key', allRoleKeys);

      if (!roleData || roleData.length === 0) {
        setLoading(false);
        return;
      }

      const roleIds = roleData.map(r => r.id);

      const { data } = await supabase
        .from('role_module_permissions')
        .select('*')
        .in('role_id', roleIds);

      setPermissions((data as unknown as ModulePermission[]) || []);
      setLoading(false);
    };

    fetchMyPermissions();
  }, [user, role, roles]);

  // Merge permissions across all roles - grant if ANY role grants the permission
  const can = useCallback((moduleKey: string, action: PermissionFlag): boolean => {
    if (role === 'super_admin' || roles.includes('super_admin' as any)) return true;
    const perms = permissions.filter(p => p.module_key === moduleKey);
    return perms.some(p => p[action] ?? false);
  }, [permissions, role, roles]);

  const canView = useCallback((moduleKey: string) => can(moduleKey, 'can_view'), [can]);
  const canCreate = useCallback((moduleKey: string) => can(moduleKey, 'can_create'), [can]);
  const canEdit = useCallback((moduleKey: string) => can(moduleKey, 'can_edit'), [can]);
  const canDelete = useCallback((moduleKey: string) => can(moduleKey, 'can_delete'), [can]);
  const canExport = useCallback((moduleKey: string) => can(moduleKey, 'can_export'), [can]);
  const canBulkUpdate = useCallback((moduleKey: string) => can(moduleKey, 'can_bulk_update'), [can]);
  const canApprove = useCallback((moduleKey: string) => can(moduleKey, 'can_approve'), [can]);
  const canExecuteAI = useCallback((moduleKey: string) => can(moduleKey, 'can_execute_ai'), [can]);

  return {
    can,
    canView,
    canCreate,
    canEdit,
    canDelete,
    canExport,
    canBulkUpdate,
    canApprove,
    canExecuteAI,
    loading,
    permissions,
  };
};
