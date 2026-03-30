import React, { useState } from 'react';
import { useUnifiedAccess, AccessCheckResult } from '@/hooks/useUnifiedAccess';
import { Lock, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import UpgradeModal from '@/components/saas/UpgradeModal';

type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'bulk_update' | 'execute_ai';

interface UnifiedAccessGateProps {
  /** Module key for RBAC + plan check */
  module?: string;
  /** Specific CRUD+ action */
  action?: Action;
  /** Feature key for feature-level RBAC */
  feature?: string;
  featureAction?: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';
  /** Plan feature key for subscription gating */
  featureKey?: string;
  /** Addon key */
  addonKey?: string;
  /** Role requirements */
  requireAdmin?: boolean;
  requireManager?: boolean;
  requireFinance?: boolean;
  /** Display name for upgrade modal */
  featureName?: string;
  /** Show upgrade/paywall UI when denied */
  showUpgrade?: boolean;
  /** Show inline badge instead of card */
  inline?: boolean;
  /** Custom fallback */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Unified gate component — replaces PermissionGate, EnhancedFeatureGate, and PlanFeatureGate.
 * Checks role, module, plan feature, addon, and trial access in a single pass.
 */
const UnifiedAccessGate: React.FC<UnifiedAccessGateProps> = ({
  module,
  action = 'view',
  feature,
  featureAction = 'view',
  featureKey,
  addonKey,
  requireAdmin,
  requireManager,
  requireFinance,
  featureName,
  showUpgrade = false,
  inline = false,
  fallback,
  children,
}) => {
  const { canAccess, isLoading } = useUnifiedAccess();
  const navigate = useNavigate();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  if (isLoading) return null;

  const result: AccessCheckResult = canAccess({
    module,
    action,
    feature,
    featureAction,
    featureKey,
    addonKey,
    requireAdmin,
    requireManager,
    requireFinance,
  });

  // Allowed — show trial badge if on trial
  if (result.allowed) {
    if (result.trialDaysLeft && result.trialDaysLeft > 0) {
      return (
        <div className="relative">
          <div className="absolute top-0 right-0 z-10 -mt-1 -mr-1">
            <Badge variant="outline" className="gap-1 text-[10px] bg-background border-amber-500/50 text-amber-600">
              <Clock className="h-2.5 w-2.5" />
              Trial: {result.trialDaysLeft}d left
            </Badge>
          </div>
          {children}
        </div>
      );
    }
    return <>{children}</>;
  }

  // Denied — role-only denial: hide or show fallback
  if (result.reason === 'no_role') {
    if (fallback) return <>{fallback}</>;
    return null;
  }

  // Denied — plan/addon denial: show upgrade UI if requested
  if (!showUpgrade) {
    if (fallback) return <>{fallback}</>;
    return null;
  }

  if (inline) {
    return (
      <>
        <Badge
          variant="outline"
          className="gap-1 cursor-pointer hover:bg-muted transition-colors"
          onClick={() => setShowUpgradeModal(true)}
        >
          <Lock className="h-3 w-3" />
          {result.reason === 'no_addon' ? 'Add-on' : result.requiredPlan === 'enterprise' ? 'Enterprise' : 'Upgrade'}
        </Badge>
        <UpgradeModal
          open={showUpgradeModal}
          onOpenChange={setShowUpgradeModal}
          featureKey={featureKey}
          featureName={featureName}
          addonKey={addonKey}
          requiredPlan={result.requiredPlan || 'growth'}
        />
      </>
    );
  }

  return (
    <>
      <Card className="border-dashed border-2 border-muted-foreground/20">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
            <Lock className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">
              {featureName || 'Premium Feature'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {result.reason === 'no_addon'
                ? `This feature requires the ${featureName || addonKey} add-on.`
                : `Upgrade to the ${result.requiredPlan === 'enterprise' ? 'Enterprise' : 'Growth'} plan to unlock this feature.`}
            </p>
          </div>
          <div className="flex gap-2">
            {result.trialAvailable && (
              <Button variant="outline" onClick={() => setShowUpgradeModal(true)} className="gap-2">
                <Clock className="h-4 w-4" />
                Start Free Trial
              </Button>
            )}
            <Button onClick={() => setShowUpgradeModal(true)} className="gap-2">
              <Lock className="h-4 w-4" />
              Unlock Feature
            </Button>
          </div>
        </CardContent>
      </Card>

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        featureKey={featureKey}
        featureName={featureName}
        addonKey={addonKey}
        requiredPlan={result.requiredPlan || 'growth'}
      />
    </>
  );
};

export default UnifiedAccessGate;
