import { useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useUnifiedAccess } from '@/hooks/useUnifiedAccess';
import { isManagerRole, isFinanceRole } from '@/types/crm';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

/**
 * Legacy-compatible permissions hook.
 * Delegates to useUnifiedAccess internally but preserves the original API surface.
 */
export const usePermissions = () => {
  const unified = useUnifiedAccess();
  const { hasModuleAccess: hasRoleModuleAccess, hasFeaturePermission, isFieldVisible, moduleAccess, roles: customRoles, isLoading: accessLoading } = useAccessControl();
  const { hasModuleAccess: hasPlanModuleAccess, hasAddon } = useFeatureAccess();

  /** Combined module access: plan + role */
  const canAccessModule = useCallback((moduleKey: string): boolean => {
    return unified.canAccess({ module: moduleKey, action: 'view' }).allowed;
  }, [unified]);

  /** Check specific CRUD+ action on a module */
  const canPerformAction = useCallback((moduleKey: string, action: Action): boolean => {
    return unified.canAccess({ module: moduleKey, action }).allowed;
  }, [unified]);

  /** Check feature-level permission */
  const canFeature = useCallback((featureKey: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    return unified.canAccess({ feature: featureKey, featureAction: action }).allowed;
  }, [unified]);

  /** Check if a record belongs to the current user */
  const isOwnRecord = unified.isOwnRecord;

  /** Can edit this specific record? (role + ownership) */
  const canEditRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (unified.isAdmin) return true;
    if (!canPerformAction(moduleKey, 'edit')) return false;
    if (unified.dataScope === 'own') return isOwnRecord(record);
    return true;
  }, [unified.isAdmin, canPerformAction, unified.dataScope, isOwnRecord]);

  /** Can delete this specific record? */
  const canDeleteRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (unified.isAdmin) return true;
    if (!canPerformAction(moduleKey, 'delete')) return false;
    if (unified.dataScope === 'own') return isOwnRecord(record);
    return true;
  }, [unified.isAdmin, canPerformAction, unified.dataScope, isOwnRecord]);

  return {
    // Role checks
    isAdmin: unified.isAdmin,
    isManager: unified.isManager,
    canSeeFinance: unified.canSeeFinance,
    effectiveRoles: unified.effectiveRoles,
    userId: unified.userId,

    // Module + action checks
    canAccessModule,
    canPerformAction,
    canFeature,
    isFieldVisible,

    // Data scope
    dataScope: unified.dataScope,
    isOwnRecord,
    canEditRecord,
    canDeleteRecord,

    // Plan checks
    hasAddon,
    hasPlanModuleAccess,

    // Unified access
    canAccess: unified.canAccess,
    refreshAccess: unified.refreshAccess,

    // Loading
    isLoading: unified.isLoading,
  };
};
