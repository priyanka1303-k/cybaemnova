import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useSubscriptionEnforcement } from '@/hooks/useSubscriptionEnforcement';
import { useFeatureTrials } from '@/hooks/useFeatureTrials';
import { isManagerRole, isFinanceRole } from '@/types/crm';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

const FULL_ACCESS_ROLES = ['admin', 'tenant_admin', 'founder', 'super_admin'];
const MANAGER_ROLES = [
  ...FULL_ACCESS_ROLES,
  'branch_manager', 'sales_manager', 'delivery_manager', 'hr_manager',
  'purchase_manager', 'finance_manager', 'operations_manager', 'marketing_manager',
];

export interface AccessCheckResult {
  allowed: boolean;
  reason?: 'no_role' | 'no_plan' | 'no_addon' | 'no_trial' | 'locked' | 'readonly' | 'limit_reached';
  requiredPlan?: string;
  trialAvailable?: boolean;
  trialDaysLeft?: number;
}

/**
 * Unified access control hook — single source of truth for all permission checks.
 * Combines: role-based (RBAC), plan-based (PBAC), addon, and trial access.
 *
 * Usage:
 *   const { canAccess } = useUnifiedAccess();
 *   const result = canAccess({ module: 'marketing', action: 'edit' });
 *   if (!result.allowed) showUpgrade(result);
 */
export const useUnifiedAccess = () => {
  const { user, role, roles: authRoles } = useAuth();
  const queryClient = useQueryClient();
  const {
    hasModuleAccess: hasRoleModuleAccess,
    hasFeaturePermission,
    isFieldVisible,
    moduleAccess,
    roles: customRoles,
    isLoading: accessLoading,
  } = useAccessControl();
  const {
    hasModuleAccess: hasPlanModuleAccess,
    hasAddon,
    loading: addonLoading,
  } = useFeatureAccess();
  const {
    hasFeature: hasSubFeature,
    canWrite,
    getRequiredPlan,
    getSubscriptionStatus,
    loading: subLoading,
  } = useSubscriptionEnforcement();
  const {
    hasActiveTrial,
    hasAddonTrial,
    getTrialDaysLeft,
    loading: trialLoading,
  } = useFeatureTrials();

  const effectiveRoles = useMemo(() => {
    const r = authRoles.length > 0 ? authRoles : (role ? [role] : []);
    return r as string[];
  }, [authRoles, role]);

  const isAdmin = useMemo(() => effectiveRoles.some(r => FULL_ACCESS_ROLES.includes(r)), [effectiveRoles]);
  const isManager = useMemo(() => effectiveRoles.some(r => MANAGER_ROLES.includes(r)), [effectiveRoles]);
  const canSeeFinance = useMemo(() => effectiveRoles.some(r => isFinanceRole(r)), [effectiveRoles]);

  const isLoading = accessLoading || addonLoading || subLoading || trialLoading;

  /**
   * Unified access check. Pass the dimensions you care about:
   * - module + action → checks role RBAC + plan access
   * - feature + featureAction → checks feature-level RBAC
   * - addonKey → checks addon purchase / trial
   * - featureKey → checks plan feature + trial
   * - requireAdmin / requireManager / requireFinance → role gates
   */
  const canAccess = useCallback((opts: {
    module?: string;
    action?: Action;
    feature?: string;
    featureAction?: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';
    featureKey?: string;
    addonKey?: string;
    requireAdmin?: boolean;
    requireManager?: boolean;
    requireFinance?: boolean;
  }): AccessCheckResult => {
    const { module, action = 'view', feature, featureAction = 'view', featureKey, addonKey, requireAdmin, requireManager, requireFinance } = opts;

    // 1. Role-level gates
    if (requireAdmin && !isAdmin) return { allowed: false, reason: 'no_role' };
    if (requireManager && !isManager) return { allowed: false, reason: 'no_role' };
    if (requireFinance && !canSeeFinance) return { allowed: false, reason: 'no_role' };

    // 2. Write check (subscription status)
    if (action !== 'view' && !canWrite()) {
      return { allowed: false, reason: 'locked' };
    }

    // 3. Module access: plan + role
    if (module) {
      if (!isAdmin) {
        const planAllows = hasPlanModuleAccess(module);
        const roleAllows = hasRoleModuleAccess(module);
        if (!planAllows && !roleAllows) {
          return { allowed: false, reason: 'no_plan', requiredPlan: 'growth' };
        }
      }

      // CRUD+ action check on module
      if (action !== 'view' && !isAdmin) {
        const hasAction = effectiveRoles.some(rk => {
          const access = moduleAccess.find(m => m.role_key === rk && m.module_key === module);
          if (!access) return false;
          switch (action) {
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
        if (!hasAction) return { allowed: false, reason: 'no_role' };
      }
    }

    // 4. Feature-level RBAC
    if (feature && !isAdmin) {
      if (!hasFeaturePermission(feature, featureAction || 'view')) {
        return { allowed: false, reason: 'no_role' };
      }
    }

    // 5. Plan feature check (subscription-level)
    if (featureKey) {
      const hasPlan = hasSubFeature(featureKey);
      const hasTrial = hasActiveTrial(featureKey);
      if (!hasPlan && !hasTrial) {
        return {
          allowed: false,
          reason: 'no_plan',
          requiredPlan: getRequiredPlan(featureKey),
          trialAvailable: true,
        };
      }
      if (hasTrial && !hasPlan) {
        return { allowed: true, trialDaysLeft: getTrialDaysLeft(featureKey) };
      }
    }

    // 6. Addon check
    if (addonKey) {
      const hasIt = hasAddon(addonKey);
      const hasTrialAddon = hasAddonTrial(addonKey);
      if (!hasIt && !hasTrialAddon) {
        return { allowed: false, reason: 'no_addon', trialAvailable: true };
      }
    }

    return { allowed: true };
  }, [isAdmin, isManager, canSeeFinance, canWrite, hasPlanModuleAccess, hasRoleModuleAccess, effectiveRoles, moduleAccess, hasFeaturePermission, hasSubFeature, hasActiveTrial, getTrialDaysLeft, hasAddon, hasAddonTrial, getRequiredPlan]);

  /** Data scope for row-level filtering */
  const dataScope = useMemo((): 'all' | 'team' | 'own' => {
    if (isAdmin) return 'all';
    if (isManager) return 'team';
    return 'own';
  }, [isAdmin, isManager]);

  /** Check record ownership */
  const isOwnRecord = useCallback((record: {
    created_by_user_id?: string | null;
    assigned_to?: string | null;
    sales_executive_id?: string | null;
    assigned_sales_executive_id?: string | null;
    source_created_by?: string | null;
  }): boolean => {
    if (!user?.id) return false;
    return (
      record.created_by_user_id === user.id ||
      record.assigned_to === user.id ||
      record.sales_executive_id === user.id ||
      record.assigned_sales_executive_id === user.id ||
      record.source_created_by === user.id
    );
  }, [user?.id]);

  /** Invalidate all access-related caches (call after plan upgrade/downgrade) */
  const refreshAccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['custom-roles'] });
    queryClient.invalidateQueries({ queryKey: ['role-module-access'] });
    queryClient.invalidateQueries({ queryKey: ['role-feature-permissions'] });
    queryClient.invalidateQueries({ queryKey: ['role-field-visibility'] });
  }, [queryClient]);

  return {
    canAccess,
    isAdmin,
    isManager,
    canSeeFinance,
    effectiveRoles,
    userId: user?.id,
    dataScope,
    isOwnRecord,
    isFieldVisible,
    isLoading,
    refreshAccess,
    // Passthrough for backward compat
    canWrite,
    getSubscriptionStatus,
    hasAddon,
    hasPlanModuleAccess,
  };
};
