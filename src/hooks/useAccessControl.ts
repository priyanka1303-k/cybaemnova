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
  tenant_id: string;
  role_key: string;
  module_key: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
  can_bulk_update: boolean;
  can_execute_ai: boolean;
  created_at: string;
  updated_at: string;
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
  const { user, role: userRole, roles: userRoles } = useAuth();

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

  // Create new role with default permissions
  const createRole = useMutation({
    mutationFn: async (role: Partial<CustomRole>) => {
      // Create the role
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

      const newRoleId = data.id;

      // Define default modules
      const defaultModules = [
        { module_key: 'dashboard', module_name: 'Dashboard' },
        { module_key: 'leads', module_name: 'Leads' },
        { module_key: 'prospects', module_name: 'Prospects' },
        { module_key: 'closures', module_name: 'Closures / Deals' },
        { module_key: 'delivery', module_name: 'Delivery' },
        { module_key: 'projects', module_name: 'Projects' },
        { module_key: 'tasks', module_name: 'Tasks' },
        { module_key: 'calling_tracker', module_name: 'Calling Tracker' },
        { module_key: 'performance', module_name: 'Performance' },
        { module_key: 'targets', module_name: 'Targets' },
        { module_key: 'incentives', module_name: 'Incentives' },
        { module_key: 'invoices', module_name: 'Invoices' },
        { module_key: 'reports', module_name: 'Reports' },
        { module_key: 'clients', module_name: 'Clients' },
        { module_key: 'support_tickets', module_name: 'Support Tickets' },
        { module_key: 'marketing', module_name: 'Marketing' },
        { module_key: 'settings', module_name: 'Settings' },
        { module_key: 'integrations', module_name: 'Integrations' },
        { module_key: 'ai_insights', module_name: 'AI Insights' },
      ];

      // Define default features
      const defaultFeatures = [
        { feature_key: 'leads_management', feature_name: 'Leads Management' },
        { feature_key: 'closures_management', feature_name: 'Closures Management' },
        { feature_key: 'delivery_management', feature_name: 'Delivery Management' },
        { feature_key: 'user_management', feature_name: 'User Management' },
        { feature_key: 'reports', feature_name: 'Reports' },
        { feature_key: 'commissions', feature_name: 'Commissions' },
        { feature_key: 'invoices', feature_name: 'Invoices' },
        { feature_key: 'email', feature_name: 'Email' },
      ];

      // Define default field visibility entries
      const defaultFields = [
        { entity_type: 'lead', field_key: 'amount', field_label: 'Amount' },
        { entity_type: 'lead', field_key: 'mobile', field_label: 'Mobile' },
        { entity_type: 'lead', field_key: 'email', field_label: 'Email' },
        { entity_type: 'closure', field_key: 'amount', field_label: 'Amount' },
        { entity_type: 'closure', field_key: 'mobile', field_label: 'Mobile' },
        { entity_type: 'closure', field_key: 'commission', field_label: 'Commission' },
      ];

      // Insert default module access (all disabled by default for new roles)
      const moduleAccessEntries = defaultModules.map(m => ({
        tenant_id: user?.id || '', // will be overridden by RLS, but required for type
        role_key: role.role_key || '',
        module_key: m.module_key,
        can_view: false,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
        can_export: false,
        can_bulk_update: false,
        can_execute_ai: false,
      }));

      await supabase.from('role_module_access').insert(moduleAccessEntries);

      // Insert default feature permissions (all disabled by default)
      const featureEntries = defaultFeatures.map(f => ({
        role_id: newRoleId,
        feature_key: f.feature_key,
        feature_name: f.feature_name,
        can_view: false,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
        can_export: false,
      }));

      await supabase.from('role_feature_permissions').insert(featureEntries);

      // Insert default field visibility (all visible by default)
      const fieldEntries = defaultFields.map(f => ({
        role_id: newRoleId,
        entity_type: f.entity_type,
        field_key: f.field_key,
        field_label: f.field_label,
        is_visible: true,
        is_editable: true,
        is_hidden: false,
      }));

      await supabase.from('role_field_visibility').insert(fieldEntries);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
      queryClient.invalidateQueries({ queryKey: ['role-module-access'] });
      queryClient.invalidateQueries({ queryKey: ['role-feature-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['role-field-visibility'] });
      toast({ title: 'Role created successfully with default permissions' });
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
  const getRoleModuleAccess = (roleKey: string) => 
    moduleAccess.filter(m => m.role_key === roleKey);

  const getRoleFeaturePermissions = (roleId: string) => 
    featurePermissions.filter(f => f.role_id === roleId);

  const getRoleFieldVisibility = (roleId: string) => 
    fieldVisibility.filter(f => f.role_id === roleId);

  // Check if current user has module access
  const hasModuleAccess = (moduleKey: string): boolean => {
    const effectiveRoles = userRoles.length > 0 ? userRoles : (userRole ? [userRole] : []);
    if (effectiveRoles.length === 0) return false;

    // Elevated roles always have access
    if (effectiveRoles.some(r => r === 'admin' || r === 'super_admin' || r === 'tenant_admin' || r === 'founder')) {
      return true;
    }

    // Additive permission model: allow if ANY assigned role grants view access
    return effectiveRoles.some(roleKey => {
      const activeRole = roles.find(r => r.role_key === roleKey && r.is_active);
      if (!activeRole) return false;
      const access = moduleAccess.find(m => m.role_key === roleKey && m.module_key === moduleKey);
      return access?.can_view ?? false;
    });
  };

  // Check if current user has feature permission
  const hasFeaturePermission = (featureKey: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    const effectiveRoles = userRoles.length > 0 ? userRoles : (userRole ? [userRole] : []);
    if (effectiveRoles.length === 0) return false;

    if (effectiveRoles.some(r => r === 'admin' || r === 'super_admin' || r === 'tenant_admin' || r === 'founder')) {
      return true;
    }

    // Additive permission model across all assigned roles
    return effectiveRoles.some(roleKey => {
      const role = roles.find(r => r.role_key === roleKey && r.is_active);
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
    });
  };

  // Check if field is visible for current user
  const isFieldVisible = (entityType: string, fieldKey: string): boolean => {
    const effectiveRoles = userRoles.length > 0 ? userRoles : (userRole ? [userRole] : []);
    if (effectiveRoles.length === 0) return true;

    if (effectiveRoles.some(r => r === 'admin' || r === 'super_admin' || r === 'tenant_admin' || r === 'founder')) {
      return true;
    }

    const visibilityEntries = effectiveRoles.flatMap(roleKey => {
      const role = roles.find(r => r.role_key === roleKey && r.is_active);
      if (!role) return [] as FieldVisibility[];
      return fieldVisibility.filter(f => f.role_id === role.id && f.entity_type === entityType && f.field_key === fieldKey);
    });

    if (visibilityEntries.length === 0) return true;
    return visibilityEntries.some(v => v.is_visible && !v.is_hidden);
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
