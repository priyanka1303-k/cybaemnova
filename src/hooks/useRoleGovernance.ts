import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface RoleTemplate {
  id: string;
  template_key: string;
  template_name: string;
  description: string | null;
  role_type: string;
  default_module_access: Record<string, boolean>;
  default_feature_permissions: Record<string, Record<string, boolean>>;
  default_field_visibility: Record<string, any>;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface TemporaryRoleAssignment {
  id: string;
  user_id: string;
  temporary_role_id: string;
  original_role_key: string;
  start_datetime: string;
  end_datetime: string;
  reason: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string | null;
  expired_at: string | null;
  user_name?: string;
  temp_role_name?: string;
}

export interface PermissionValidationRule {
  id: string;
  rule_key: string;
  rule_name: string;
  description: string | null;
  required_permission: string;
  dependent_permission: string;
  error_message: string;
  is_active: boolean;
}

export interface RoleGovernanceAudit {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  actor_id: string;
  actor_name: string | null;
  old_values: any;
  new_values: any;
  reason: string | null;
  metadata: any;
  created_at: string;
}

export const LIFECYCLE_STATES = [
  { value: 'onboarding', label: 'Onboarding', color: 'bg-blue-100 text-blue-800', description: 'New user with limited access' },
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800', description: 'Normal system access' },
  { value: 'on_pip', label: 'On PIP', color: 'bg-orange-100 text-orange-800', description: 'Restricted approvals' },
  { value: 'notice_period', label: 'Notice Period', color: 'bg-yellow-100 text-yellow-800', description: 'Read-only, no new assignments' },
  { value: 'exited', label: 'Exited', color: 'bg-red-100 text-red-800', description: 'Access frozen' },
  { value: 'disabled', label: 'Disabled', color: 'bg-gray-100 text-gray-800', description: 'Account disabled' },
] as const;

export type LifecycleState = typeof LIFECYCLE_STATES[number]['value'];

export const useRoleGovernance = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Fetch role templates
  const { data: roleTemplates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ['role-templates'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('role_templates')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (error) throw error;
      return data as RoleTemplate[];
    },
  });

  // Fetch temporary role assignments
  const { data: temporaryAssignments = [], isLoading: assignmentsLoading } = useQuery({
    queryKey: ['temporary-role-assignments'],
    queryFn: async () => {
      // First get the assignments
      const { data: assignments, error } = await supabase
        .from('temporary_role_assignments')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching temporary role assignments:', error);
        return [];
      }
      
      if (!assignments || assignments.length === 0) {
        return [];
      }

      // Get unique user IDs and role IDs
      const userIds = [...new Set(assignments.map(a => a.user_id))];
      const roleIds = [...new Set(assignments.map(a => a.temporary_role_id))];

      // Fetch profiles separately
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      // Fetch custom roles separately
      const { data: roles } = await supabase
        .from('custom_roles')
        .select('id, role_name')
        .in('id', roleIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p.full_name]));
      const roleMap = new Map((roles || []).map(r => [r.id, r.role_name]));

      return assignments.map((item) => ({
        ...item,
        user_name: profileMap.get(item.user_id) || 'Unknown',
        temp_role_name: roleMap.get(item.temporary_role_id) || 'Unknown Role',
      })) as TemporaryRoleAssignment[];
    },
  });

  // Fetch permission validation rules
  const { data: validationRules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['permission-validation-rules'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('permission_validation_rules')
        .select('*')
        .eq('is_active', true);
      if (error) throw error;
      return data as PermissionValidationRule[];
    },
  });

  // Fetch governance audit logs
  const { data: auditLogs = [], isLoading: auditLoading } = useQuery({
    queryKey: ['role-governance-audit'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('role_governance_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as RoleGovernanceAudit[];
    },
  });

  // Create role from template
  const createRoleFromTemplate = useMutation({
    mutationFn: async ({ 
      template, 
      roleKey, 
      roleName, 
      description 
    }: { 
      template: RoleTemplate; 
      roleKey: string; 
      roleName: string; 
      description?: string;
    }) => {
      // Create the custom role
      const { data: newRole, error: roleError } = await supabase
        .from('custom_roles')
        .insert({
          role_key: roleKey,
          role_name: roleName,
          description: description || template.description,
          role_type: template.role_type,
          is_system_role: false,
          is_active: true,
          display_order: 10,
          created_by: user?.id,
        })
        .select()
        .single();

      if (roleError) throw roleError;

      // Create module access entries based on template
      const moduleAccessEntries = Object.entries(template.default_module_access || {}).map(([moduleKey, hasAccess]) => ({
        tenant_id: user?.id || '',
        role_key: newRole.role_key,
        module_key: moduleKey,
        can_view: !!hasAccess,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
        can_export: false,
        can_bulk_update: false,
        can_execute_ai: false,
      }));

      if (moduleAccessEntries.length > 0) {
        const { error: moduleError } = await supabase
          .from('role_module_access')
          .insert(moduleAccessEntries);
        if (moduleError) throw moduleError;
      }

      // Log to governance audit
      await (supabase as any).from('role_governance_audit').insert({
        action_type: 'ROLE_CREATED_FROM_TEMPLATE',
        entity_type: 'custom_roles',
        entity_id: newRole.id,
        actor_id: user?.id,
        old_values: { template_key: template.template_key },
        new_values: { role_key: roleKey, role_name: roleName },
      });

      return newRole;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
      queryClient.invalidateQueries({ queryKey: ['role-module-access'] });
      queryClient.invalidateQueries({ queryKey: ['role-governance-audit'] });
      toast({ title: 'Role created from template successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create role', description: error.message, variant: 'destructive' });
    },
  });

  // Assign temporary role
  const assignTemporaryRole = useMutation({
    mutationFn: async ({
      userId,
      tempRoleId,
      originalRoleKey,
      startDatetime,
      endDatetime,
      reason,
    }: {
      userId: string;
      tempRoleId: string;
      originalRoleKey: string;
      startDatetime: string;
      endDatetime: string;
      reason?: string;
    }) => {
      const { data, error } = await (supabase as any)
        .from('temporary_role_assignments')
        .insert({
          user_id: userId,
          temporary_role_id: tempRoleId,
          original_role_key: originalRoleKey,
          start_datetime: startDatetime,
          end_datetime: endDatetime,
          reason,
          is_active: true,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Log to governance audit
      await (supabase as any).from('role_governance_audit').insert({
        action_type: 'TEMPORARY_ROLE_ASSIGNED',
        entity_type: 'temporary_role_assignments',
        entity_id: data.id,
        actor_id: user?.id,
        new_values: { user_id: userId, temp_role_id: tempRoleId, start: startDatetime, end: endDatetime },
        reason,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temporary-role-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['role-governance-audit'] });
      toast({ title: 'Temporary role assigned successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign temporary role', description: error.message, variant: 'destructive' });
    },
  });

  // Revoke temporary role
  const revokeTemporaryRole = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await (supabase as any)
        .from('temporary_role_assignments')
        .update({
          is_active: false,
          expired_at: new Date().toISOString(),
          reverted_by: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', assignmentId);

      if (error) throw error;

      // Log to governance audit
      await (supabase as any).from('role_governance_audit').insert({
        action_type: 'TEMPORARY_ROLE_REVOKED',
        entity_type: 'temporary_role_assignments',
        entity_id: assignmentId,
        actor_id: user?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temporary-role-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['role-governance-audit'] });
      toast({ title: 'Temporary role revoked successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to revoke temporary role', description: error.message, variant: 'destructive' });
    },
  });

  // Update user lifecycle state
  const updateUserLifecycle = useMutation({
    mutationFn: async ({
      userId,
      lifecycleState,
      pipStartDate,
      noticePeriodStart,
      noticePeriodEnd,
    }: {
      userId: string;
      lifecycleState: LifecycleState;
      pipStartDate?: string;
      noticePeriodStart?: string;
      noticePeriodEnd?: string;
    }) => {
      const updates: any = {
        lifecycle_state: lifecycleState,
        lifecycle_changed_at: new Date().toISOString(),
        lifecycle_changed_by: user?.id,
      };

      if (pipStartDate) updates.pip_start_date = pipStartDate;
      if (noticePeriodStart) updates.notice_period_start = noticePeriodStart;
      if (noticePeriodEnd) updates.notice_period_end = noticePeriodEnd;

      // Handle auto-actions based on lifecycle state
      if (lifecycleState === 'exited' || lifecycleState === 'disabled') {
        updates.is_active = false;
        updates.user_status = lifecycleState === 'exited' ? 'exit' : 'disabled';
      } else if (lifecycleState === 'active') {
        updates.is_active = true;
        updates.user_status = 'active';
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      // Log to governance audit
      await (supabase as any).from('role_governance_audit').insert({
        action_type: 'USER_LIFECYCLE_CHANGED',
        entity_type: 'profiles',
        entity_id: userId,
        actor_id: user?.id,
        new_values: { lifecycle_state: lifecycleState },
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enhanced-users'] });
      queryClient.invalidateQueries({ queryKey: ['role-governance-audit'] });
      toast({ title: 'User lifecycle updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update lifecycle', description: error.message, variant: 'destructive' });
    },
  });

  // Validate permissions before save
  const validatePermissions = (permissions: Record<string, boolean>): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    for (const rule of validationRules) {
      const hasRequired = permissions[rule.required_permission];
      const hasDependent = permissions[rule.dependent_permission];

      // If the required permission is enabled but the dependent is not, it's an error
      if (hasRequired && !hasDependent) {
        errors.push(rule.error_message);
      }
    }

    return { valid: errors.length === 0, errors };
  };

  // Check if user has active temporary role
  const getActiveTemporaryRole = (userId: string) => {
    const now = new Date();
    return temporaryAssignments.find(
      a => a.user_id === userId && 
           a.is_active && 
           new Date(a.start_datetime) <= now && 
           new Date(a.end_datetime) > now
    );
  };

  return {
    roleTemplates,
    temporaryAssignments,
    validationRules,
    auditLogs,
    isLoading: templatesLoading || assignmentsLoading || rulesLoading || auditLoading,
    createRoleFromTemplate,
    assignTemporaryRole,
    revokeTemporaryRole,
    updateUserLifecycle,
    validatePermissions,
    getActiveTemporaryRole,
  };
};
