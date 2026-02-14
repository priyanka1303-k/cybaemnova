import React from 'react';
import { useSubscriptionEnforcement } from '@/hooks/useSubscriptionEnforcement';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowUpCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface PlanFeatureGateProps {
  featureKey: string;
  featureName?: string;
  children: React.ReactNode;
  /** Show locked badge inline instead of full card */
  inline?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Gates content behind plan-level feature flags.
 * Shows upgrade prompt if feature not available in current plan.
 */
const PlanFeatureGate: React.FC<PlanFeatureGateProps> = ({
  featureKey,
  featureName,
  children,
  inline = false,
  fallback,
}) => {
  const { hasFeature, getRequiredPlan } = useSubscriptionEnforcement();
  const navigate = useNavigate();

  if (hasFeature(featureKey)) {
    return <>{children}</>;
  }

  if (fallback) return <>{fallback}</>;

  const requiredPlan = getRequiredPlan(featureKey);

  if (inline) {
    return (
      <Badge variant="outline" className="gap-1 cursor-pointer" onClick={() => navigate('/billing')}>
        <Lock className="h-3 w-3" />
        {requiredPlan === 'enterprise' ? 'Enterprise' : 'Growth'}
      </Badge>
    );
  }

  return (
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
            This feature requires the <strong className="capitalize">{requiredPlan}</strong> plan or higher.
          </p>
        </div>
        <Button onClick={() => navigate('/billing')} className="gap-2">
          <ArrowUpCircle className="h-4 w-4" />
          Upgrade to {requiredPlan === 'enterprise' ? 'Enterprise' : 'Growth'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default PlanFeatureGate;
