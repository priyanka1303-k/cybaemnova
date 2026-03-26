import { useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { isManagerRole, isFinanceRole } from '@/types/crm';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

const FULL_ACCESS_ROLES = ['admin', 'tenant_admin', 'founder', 'super_admin'];
const MANAGER_ROLES = [...FULL_ACCESS_ROLES, 'branch_manager', 'sales_manager', 'delivery_manager', 'hr_manager', 'purchase_manager', 'finance_manager', 'operations_manager', 'marketing_manager'];

export const usePermissions = () => {
  const { user, role, roles: authRoles } = useAuth();
  const { hasModuleAccess: hasRoleModuleAccess, hasFeaturePermission, isFieldVisible, moduleAccess, roles: customRoles, isLoading: accessLoading } = useAccessControl();
  const { hasModuleAccess: hasPlanModuleAccess, hasAddon } = useFeatureAccess();

  const effectiveRoles = useMemo(() => {
    const r = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return r as string[];
  }, [authRoles, role]);

  /** Is the user an admin-level role? */
  const isAdmin = useMemo(() => effectiveRoles.some(r => FULL_ACCESS_ROLES.includes(r)), [effectiveRoles]);

  /** Is the user a manager-level role? */
  const isManager = useMemo(() => effectiveRoles.some(r => MANAGER_ROLES.includes(r)), [effectiveRoles]);

  /** Can see financial data? */
  const canSeeFinance = useMemo(() => effectiveRoles.some(r => isFinanceRole(r)), [effectiveRoles]);

  /** Combined module access: plan + role */
  const canAccessModule = useCallback((moduleKey: string): boolean => {
    if (isAdmin) return true;
    // Plan must allow the module AND role must grant view access
    const planAllows = hasPlanModuleAccess(moduleKey);
    const roleAllows = hasRoleModuleAccess(moduleKey);
    return planAllows || roleAllows;
  }, [isAdmin, hasPlanModuleAccess, hasRoleModuleAccess]);

  /** Check specific CRUD+ action on a module */
  const canPerformAction = useCallback((moduleKey: string, action: Action): boolean => {
    if (isAdmin) return true;
    if (!canAccessModule(moduleKey)) return false;

    // Map action to module access columns
    const roleKey = effectiveRoles.find(r => {
      const access = moduleAccess.find(m => m.role_key === r && m.module_key === moduleKey);
      if (!access) return false;
      switch (action) {
        case 'view': return access.can_view;
        case 'create': return access.can_create;
        case 'edit': return access.can_edit;
        case 'delete': return access.can_delete;
        case 'approve': return access.can_approve;
        case 'export': return access.can_export;
        case 'bulk_update': return access.can_bulk_update;
        case 'execute_ai': return access.can_execute_ai;
        default: return false;
      }
    });
    return !!roleKey;
  }, [isAdmin, canAccessModule, effectiveRoles, moduleAccess]);

  /** Check feature-level permission */
  const canFeature = useCallback((featureKey: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    if (isAdmin) return true;
    return hasFeaturePermission(featureKey, action);
  }, [isAdmin, hasFeaturePermission]);

  /** Data scope: what level of data can user see? */
  const dataScope = useMemo((): 'all' | 'team' | 'own' => {
    if (isAdmin) return 'all';
    if (isManager) return 'team';
    return 'own';
  }, [isAdmin, isManager]);

  /** Check if a record belongs to the current user */
  const isOwnRecord = useCallback((record: { 
    created_by_user_id?: string | null; 
    assigned_to?: string | null;
    sales_executive_id?: string | null;
    assigned_sales_executive_id?: string | null;
  }): boolean => {
    if (!user?.id) return false;
    return (
      record.created_by_user_id === user.id ||
      record.assigned_to === user.id ||
      record.sales_executive_id === user.id ||
      record.assigned_sales_executive_id === user.id
    );
  }, [user?.id]);

  /** Can edit this specific record? (role + ownership) */
  const canEditRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (isAdmin) return true;
    if (!canPerformAction(moduleKey, 'edit')) return false;
    if (dataScope === 'own') return isOwnRecord(record);
    return true; // managers can edit team data
  }, [isAdmin, canPerformAction, dataScope, isOwnRecord]);

  /** Can delete this specific record? */
  const canDeleteRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (isAdmin) return true;
    if (!canPerformAction(moduleKey, 'delete')) return false;
    if (dataScope === 'own') return isOwnRecord(record);
    return true;
  }, [isAdmin, canPerformAction, dataScope, isOwnRecord]);

  return {
    // Role checks
    isAdmin,
    isManager,
    canSeeFinance,
    effectiveRoles,
    userId: user?.id,

    // Module + action checks
    canAccessModule,
    canPerformAction,
    canFeature,
    isFieldVisible,

    // Data scope
    dataScope,
    isOwnRecord,
    canEditRecord,
    canDeleteRecord,

    // Plan checks
    hasAddon,
    hasPlanModuleAccess,

    // Loading
    isLoading: accessLoading,
  };
};
