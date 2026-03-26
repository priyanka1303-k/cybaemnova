import React from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

interface PermissionGateProps {
  /** Module key to check access for */
  module?: string;
  /** Specific action required */
  action?: Action;
  /** Feature key for feature-level permissions */
  feature?: string;
  /** Feature action for feature-level permissions */
  featureAction?: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';
  /** Require admin role */
  requireAdmin?: boolean;
  /** Require manager role */
  requireManager?: boolean;
  /** Require finance role */
  requireFinance?: boolean;
  /** Show upgrade prompt instead of hiding */
  showUpgrade?: boolean;
  /** Custom fallback when access denied */
  fallback?: React.ReactNode;
  /** Children to render when access granted */
  children: React.ReactNode;
}

/**
 * Conditionally renders children based on role, module, and plan permissions.
 * - No access + showUpgrade → shows upgrade button
 * - No access + fallback → shows fallback
 * - No access → renders nothing
 */
const PermissionGate: React.FC<PermissionGateProps> = ({
  module,
  action = 'view',
  feature,
  featureAction = 'view',
  requireAdmin,
  requireManager,
  requireFinance,
  showUpgrade,
  fallback,
  children,
}) => {
  const { isAdmin, isManager, canSeeFinance, canAccessModule, canPerformAction, canFeature, isLoading } = usePermissions();
  const navigate = useNavigate();

  // While loading, render nothing to avoid flicker
  if (isLoading) return null;

  let hasAccess = true;

  // Role-level checks
  if (requireAdmin && !isAdmin) hasAccess = false;
  if (requireManager && !isManager) hasAccess = false;
  if (requireFinance && !canSeeFinance) hasAccess = false;

  // Module-level checks
  if (hasAccess && module) {
    if (action === 'view') {
      hasAccess = canAccessModule(module);
    } else {
      hasAccess = canPerformAction(module, action);
    }
  }

  // Feature-level checks
  if (hasAccess && feature) {
    hasAccess = canFeature(feature, featureAction);
  }

  if (hasAccess) return <>{children}</>;

  // Access denied paths
  if (showUpgrade) {
    return (
      <div className="flex flex-col items-center justify-center p-6 border border-dashed border-border rounded-lg bg-muted/30 text-center gap-3">
        <Lock className="w-8 h-8 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium text-foreground">Feature Locked</p>
          <p className="text-xs text-muted-foreground mt-1">
            Upgrade your plan or contact your admin to access this feature.
          </p>
        </div>
        <Button size="sm" variant="default" onClick={() => navigate('/billing')}>
          Upgrade Plan
        </Button>
      </div>
    );
  }

  if (fallback) return <>{fallback}</>;

  return null;
};

export default PermissionGate;
