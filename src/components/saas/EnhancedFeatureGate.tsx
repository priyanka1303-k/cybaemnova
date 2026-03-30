import React, { useState } from 'react';
import { useSubscriptionEnforcement } from '@/hooks/useSubscriptionEnforcement';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useFeatureTrials } from '@/hooks/useFeatureTrials';
import { Lock, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import UpgradeModal from './UpgradeModal';

interface EnhancedFeatureGateProps {
  /** Plan-level feature key */
  featureKey?: string;
  /** Addon key */
  addonKey?: string;
  /** Display name for the feature */
  featureName?: string;
  children: React.ReactNode;
  /** Show inline badge instead of full card */
  inline?: boolean;
  /** Custom fallback component */
  fallback?: React.ReactNode;
}

/**
 * Unified feature gate that checks:
 * 1. Plan-level feature access
 * 2. Addon access
 * 3. Active feature trials
 * Shows upgrade modal with trial + purchase options when blocked.
 */
const EnhancedFeatureGate: React.FC<EnhancedFeatureGateProps> = ({
  featureKey,
  addonKey,
  featureName,
  children,
  inline = false,
  fallback,
}) => {
  const { hasFeature, getRequiredPlan } = useSubscriptionEnforcement();
  const { hasAddon } = useFeatureAccess();
  const { hasActiveTrial, getTrialDaysLeft } = useFeatureTrials();
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Check access: plan feature → addon → trial
  const hasPlanAccess = featureKey ? hasFeature(featureKey) : true;
  const hasAddonAccess = addonKey ? hasAddon(addonKey) : true;
  const hasTrialAccess = featureKey ? hasActiveTrial(featureKey) : false;
  const trialDaysLeft = featureKey ? getTrialDaysLeft(featureKey) : 0;

  const hasAccess = (hasPlanAccess && hasAddonAccess) || hasTrialAccess;

  if (hasAccess) {
    // Show trial badge if on trial
    if (hasTrialAccess && !hasPlanAccess) {
      return (
        <div className="relative">
          <div className="absolute top-0 right-0 z-10 -mt-1 -mr-1">
            <Badge variant="outline" className="gap-1 text-[10px] bg-background border-amber-500/50 text-amber-600">
              <Clock className="h-2.5 w-2.5" />
              Trial: {trialDaysLeft}d left
            </Badge>
          </div>
          {children}
        </div>
      );
    }
    return <>{children}</>;
  }

  if (fallback) return <>{fallback}</>;

  const requiredPlan = featureKey ? getRequiredPlan(featureKey) : 'growth';

  if (inline) {
    return (
      <>
        <Badge
          variant="outline"
          className="gap-1 cursor-pointer hover:bg-muted transition-colors"
          onClick={() => setShowUpgrade(true)}
        >
          <Lock className="h-3 w-3" />
          {addonKey ? 'Add-on' : requiredPlan === 'enterprise' ? 'Enterprise' : 'Upgrade'}
        </Badge>
        <UpgradeModal
          open={showUpgrade}
          onOpenChange={setShowUpgrade}
          featureKey={featureKey}
          featureName={featureName}
          addonKey={addonKey}
          requiredPlan={requiredPlan}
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
              {addonKey
                ? `This feature requires the ${featureName || addonKey} add-on.`
                : `This feature requires the ${requiredPlan === 'enterprise' ? 'Enterprise' : 'Growth'} plan.`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowUpgrade(true)} className="gap-2">
              <Lock className="h-4 w-4" />
              Unlock Feature
            </Button>
          </div>
        </CardContent>
      </Card>

      <UpgradeModal
        open={showUpgrade}
        onOpenChange={setShowUpgrade}
        featureKey={featureKey}
        featureName={featureName}
        addonKey={addonKey}
        requiredPlan={requiredPlan}
      />
    </>
  );
};

export default EnhancedFeatureGate;
