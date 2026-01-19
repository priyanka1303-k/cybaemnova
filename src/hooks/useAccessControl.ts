import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface CustomRole {
  id: string;
  role_key: string;
  role_name: string;
  description: string | null;
  role_type: 'founder' | 'manager' | 'executive' | 'support' | 'client';
  is_system_role: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface ModuleAccess {
  id: string;
  role_id: string;
  module_key: string;
  module_name: string;
  has_access: boolean;
}

export interface FeaturePermission {
  id: string;
  role_id: string;
  feature_key: string;
  feature_name: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
}

export interface FieldVisibility {
  id: string;
  role_id: string;
  entity_type: string;
  field_key: string;
  field_label: string;
  is_visible: boolean;
  is_editable: boolean;
  is_hidden: boolean;
}

export const useAccessControl = () => {
  const queryClient = useQueryClient();
  const { user, role: userRole } = useAuth();

  // Fetch all custom roles
  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['custom-roles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_roles')
        .select('*')
        .order('display_order');
      if (error) throw error;
      return data as CustomRole[];
    },
  });

  // Fetch module access for all roles
  const { data: moduleAccess = [], isLoading: moduleLoading } = useQuery({
    queryKey: ['role-module-access'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_module_access')
        .select('*');
      if (error) throw error;
      return data as ModuleAccess[];
    },
  });

  // Fetch feature permissions for all roles
  const { data: featurePermissions = [], isLoading: featureLoading } = useQuery({
    queryKey: ['role-feature-permissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_feature_permissions')
        .select('*');
      if (error) throw error;
      return data as FeaturePermission[];
    },
  });

  // Fetch field visibility for all roles
  const { data: fieldVisibility = [], isLoading: fieldLoading } = useQuery({
    queryKey: ['role-field-visibility'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_field_visibility')
        .select('*');
      if (error) throw error;
      return data as FieldVisibility[];
    },
  });

  // Create new role
  const createRole = useMutation({
    mutationFn: async (role: Partial<CustomRole>) => {
      const { data, error } = await supabase
        .from('custom_roles')
        .insert({
          role_key: role.role_key,
          role_name: role.role_name,
          description: role.description,
          role_type: role.role_type,
          is_system_role: false,
          is_active: true,
          display_order: role.display_order || 10,
          created_by: user?.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
      toast({ title: 'Role created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create role', description: error.message, variant: 'destructive' });
    },
  });

  // Update role
  const updateRole = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CustomRole> & { id: string }) => {
      // Get old values for audit
      const oldRole = roles.find(r => r.id === id);
      
      const { error } = await supabase
        .from('custom_roles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      // Log to governance audit
      await (supabase as any).from('role_governance_audit').insert({
        action_type: 'ROLE_UPDATED',
        entity_type: 'custom_roles',
        entity_id: id,
        actor_id: user?.id,
        old_values: oldRole ? { role_name: oldRole.role_name, description: oldRole.description, role_type: oldRole.role_type } : null,
        new_values: updates,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
      queryClient.invalidateQueries({ queryKey: ['role-governance-audit'] });
      toast({ title: 'Role updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update role', description: error.message, variant: 'destructive' });
    },
  });

  // Check if role is assigned to any users
  const checkRoleAssignment = async (roleKey: string): Promise<{ count: number; userNames: string[] }> => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('user_id, profiles(full_name)')
      .eq('role', roleKey as any);
    
    if (error) throw error;
    
    const userNames = (data || []).map((r: any) => r.profiles?.full_name || 'Unknown');
    return { count: data?.length || 0, userNames };
  };

  // Delete role (soft delete - only if not assigned)
  const deleteRole = useMutation({
    mutationFn: async (roleId: string) => {
      // Get the role first
      const role = roles.find(r => r.id === roleId);
      if (!role) throw new Error('Role not found');
      
      // Check if system role
      if (role.is_system_role) {
        throw new Error('System roles cannot be deleted');
      }
      
      // Check if role is assigned to any users
      const assignment = await checkRoleAssignment(role.role_key);
      if (assignment.count > 0) {
        throw new Error(`This role is assigned to ${assignment.count} user(s): ${assignment.userNames.slice(0, 3).join(', ')}${assignment.count > 3 ? '...' : ''}. Reassign users before deleting.`);
      }
      
      // Soft delete - set is_active to false
      const { error } = await supabase
        .from('custom_roles')
        .update({ is_active: false })
        .eq('id', roleId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
      toast({ title: 'Role deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Cannot delete role', description: error.message, variant: 'destructive' });
    },
  });

  // Update module access
  const updateModuleAccess = useMutation({
    mutationFn: async ({ id, has_access }: { id: string; has_access: boolean }) => {
      const { error } = await supabase
        .from('role_module_access')
        .update({ has_access, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-module-access'] });
      toast({ title: 'Module access updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update access', description: error.message, variant: 'destructive' });
    },
  });

  // Update feature permission
  const updateFeaturePermission = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FeaturePermission> & { id: string }) => {
      const { error } = await supabase
        .from('role_feature_permissions')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-feature-permissions'] });
      toast({ title: 'Permission updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update permission', description: error.message, variant: 'destructive' });
    },
  });

  // Update field visibility
  const updateFieldVisibility = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FieldVisibility> & { id: string }) => {
      const { error } = await supabase
        .from('role_field_visibility')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-field-visibility'] });
      toast({ title: 'Field visibility updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update visibility', description: error.message, variant: 'destructive' });
    },
  });

  // Helper functions
  const getRoleModuleAccess = (roleId: string) => 
    moduleAccess.filter(m => m.role_id === roleId);

  const getRoleFeaturePermissions = (roleId: string) => 
    featurePermissions.filter(f => f.role_id === roleId);

  const getRoleFieldVisibility = (roleId: string) => 
    fieldVisibility.filter(f => f.role_id === roleId);

  // Check if current user has module access
  const hasModuleAccess = (moduleKey: string): boolean => {
    if (!userRole) return false;
    if (userRole === 'admin') return true;
    
    const role = roles.find(r => r.role_key === userRole);
    if (!role) return false;
    
    const access = moduleAccess.find(m => m.role_id === role.id && m.module_key === moduleKey);
    return access?.has_access ?? false;
  };

  // Check if current user has feature permission
  const hasFeaturePermission = (featureKey: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    if (!userRole) return false;
    if (userRole === 'admin') return true;
    
    const role = roles.find(r => r.role_key === userRole);
    if (!role) return false;
    
    const permission = featurePermissions.find(f => f.role_id === role.id && f.feature_key === featureKey);
    if (!permission) return false;
    
    switch (action) {
      case 'view': return permission.can_view;
      case 'create': return permission.can_create;
      case 'edit': return permission.can_edit;
      case 'delete': return permission.can_delete;
      case 'approve': return permission.can_approve;
      case 'export': return permission.can_export;
      default: return false;
    }
  };

  // Check if field is visible for current user
  const isFieldVisible = (entityType: string, fieldKey: string): boolean => {
    if (!userRole) return true;
    if (userRole === 'admin') return true;
    
    const role = roles.find(r => r.role_key === userRole);
    if (!role) return true;
    
    const visibility = fieldVisibility.find(
      f => f.role_id === role.id && f.entity_type === entityType && f.field_key === fieldKey
    );
    
    if (!visibility) return true;
    return visibility.is_visible && !visibility.is_hidden;
  };

  // Get only active roles for assignment dropdowns
  const activeRoles = roles.filter(r => r.is_active);

  return {
    roles,
    activeRoles,
    moduleAccess,
    featurePermissions,
    fieldVisibility,
    isLoading: rolesLoading || moduleLoading || featureLoading || fieldLoading,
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
    hasModuleAccess,
    hasFeaturePermission,
    isFieldVisible,
  };
};
