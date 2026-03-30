import { useCallback } from 'react';
import { useUnifiedAccess } from '@/hooks/useUnifiedAccess';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

/**
 * Legacy-compatible permissions hook.
 * Delegates entirely to useUnifiedAccess — does NOT call useAccessControl
 * or useFeatureAccess directly to avoid duplicate hook instances.
 */
export const usePermissions = () => {
  const unified = useUnifiedAccess();

  /** Combined module access: plan + role */
  const canAccessModule = useCallback((moduleKey: string): boolean => {
    return unified.canAccess({ module: moduleKey, action: 'view' }).allowed;
  }, [unified.canAccess]);

  /** Check specific CRUD+ action on a module */
  const canPerformAction = useCallback((moduleKey: string, action: Action): boolean => {
    return unified.canAccess({ module: moduleKey, action }).allowed;
  }, [unified.canAccess]);

  /** Check feature-level permission */
  const canFeature = useCallback((featureKey: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    return unified.canAccess({ feature: featureKey, featureAction: action }).allowed;
  }, [unified.canAccess]);

  const isOwnRecord = unified.isOwnRecord;

  const canEditRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (unified.isAdmin) return true;
    if (!canPerformAction(moduleKey, 'edit')) return false;
    if (unified.dataScope === 'own') return isOwnRecord(record);
    return true;
  }, [unified.isAdmin, canPerformAction, unified.dataScope, isOwnRecord]);

  const canDeleteRecord = useCallback((moduleKey: string, record: Parameters<typeof isOwnRecord>[0]): boolean => {
    if (unified.isAdmin) return true;
    if (!canPerformAction(moduleKey, 'delete')) return false;
    if (unified.dataScope === 'own') return isOwnRecord(record);
    return true;
  }, [unified.isAdmin, canPerformAction, unified.dataScope, isOwnRecord]);

  return {
    isAdmin: unified.isAdmin,
    isManager: unified.isManager,
    canSeeFinance: unified.canSeeFinance,
    effectiveRoles: unified.effectiveRoles,
    userId: unified.userId,
    canAccessModule,
    canPerformAction,
    canFeature,
    isFieldVisible: unified.isFieldVisible,
    dataScope: unified.dataScope,
    isOwnRecord,
    canEditRecord,
    canDeleteRecord,
    hasAddon: unified.hasAddon,
    hasPlanModuleAccess: unified.hasPlanModuleAccess,
    canAccess: unified.canAccess,
    refreshAccess: unified.refreshAccess,
    isLoading: unified.isLoading,
  };
};
