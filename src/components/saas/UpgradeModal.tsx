import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Lock, ArrowUpCircle, Zap, Clock, Check, Sparkles, Crown, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFeatureTrials } from '@/hooks/useFeatureTrials';
import { useTenant } from '@/contexts/TenantContext';
import { useDynamicPlans } from '@/hooks/useDynamicPlans';
import { useToast } from '@/hooks/use-toast';
import { getAddonByKey } from '@/lib/addonDefinitions';

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureKey?: string;
  featureName?: string;
  addonKey?: string;
  requiredPlan?: string;
  /** Disable the trial option */
  disableTrial?: boolean;
}

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="h-5 w-5 text-blue-500" />,
  growth: <Sparkles className="h-5 w-5 text-amber-500" />,
  enterprise: <Crown className="h-5 w-5 text-purple-500" />,
};

const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  onOpenChange,
  featureKey,
  featureName,
  addonKey,
  requiredPlan = 'growth',
  disableTrial = false,
}) => {
  const navigate = useNavigate();
  const { startTrial, hasActiveTrial } = useFeatureTrials();
  const { tenant } = useTenant();
  const { plans } = useDynamicPlans();
  const { toast } = useToast();
  const [startingTrial, setStartingTrial] = useState(false);

  const addon = addonKey ? getAddonByKey(addonKey) : null;
  const currentPlan = (tenant?.plan || 'starter').toLowerCase();
  const alreadyOnTrial = featureKey ? hasActiveTrial(featureKey) : false;

  const handleStartTrial = async () => {
    if (!featureKey) return;
    setStartingTrial(true);
    const result = await startTrial(featureKey, addonKey, 7);
    setStartingTrial(false);

    if (result.success) {
      toast({ title: '🎉 Trial Started!', description: `You have 7 days to try ${featureName || featureKey}.` });
      onOpenChange(false);
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const handleUpgrade = () => {
    onOpenChange(false);
    navigate('/billing');
  };

  const handleAddonPurchase = () => {
    onOpenChange(false);
    navigate('/billing?tab=addons');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                {featureName || 'Premium Feature'}
              </DialogTitle>
              <DialogDescription className="mt-0.5">
                {addon
                  ? `This feature requires the ${addon.name} add-on.`
                  : `Upgrade to ${requiredPlan === 'enterprise' ? 'Enterprise' : 'Growth'} to unlock this.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Feature highlights */}
        {addon && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-4 pb-3">
              <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                {addon.name} Add-on
              </h4>
              <ul className="space-y-1.5">
                {addon.features.slice(0, 4).map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                    {f.label}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Plan comparison from DB (when no addon) */}
        {!addon && (
          <div className="grid gap-2">
            {plans
              .filter(p => p.display_order >= (plans.find(cp => cp.plan_key === currentPlan)?.display_order ?? 0))
              .map((plan) => {
                const isCurrent = plan.plan_key === currentPlan;
                const isRequired = plan.plan_key === requiredPlan;
                const icon = planIcons[plan.plan_key] || <Zap className="h-5 w-5" />;

                return (
                  <Card
                    key={plan.id}
                    className={`transition-colors ${isRequired ? 'border-primary bg-primary/5' : ''} ${isCurrent ? 'opacity-60' : ''}`}
                  >
                    <CardContent className="flex items-center justify-between py-3 px-4">
                      <div className="flex items-center gap-3">
                        {icon}
                        <div>
                          <span className="text-sm font-medium">{plan.plan_name}</span>
                          {isCurrent && (
                            <Badge variant="secondary" className="ml-2 text-[10px]">Current</Badge>
                          )}
                          {isRequired && !isCurrent && (
                            <Badge className="ml-2 text-[10px] bg-primary text-primary-foreground">Required</Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        <span className="font-medium">₹{plan.monthly_price_per_user.toLocaleString()}</span>/user/mo
                        <br />Up to {plan.max_users} users
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        )}

        <Separator />

        {/* Actions */}
        <div className="flex flex-col gap-2">
          {/* Trial option */}
          {!disableTrial && featureKey && !alreadyOnTrial && (
            <Button
              variant="outline"
              className="w-full gap-2 border-primary/30 hover:bg-primary/5"
              onClick={handleStartTrial}
              disabled={startingTrial}
            >
              <Clock className="h-4 w-4" />
              {startingTrial ? 'Starting Trial...' : 'Try Free for 7 Days'}
            </Button>
          )}

          {alreadyOnTrial && (
            <div className="text-center text-sm text-muted-foreground py-1">
              <Badge variant="outline" className="gap-1">
                <Clock className="h-3 w-3" />
                Trial Active
              </Badge>
            </div>
          )}

          {/* Upgrade / Purchase */}
          {addon ? (
            <Button className="w-full gap-2" onClick={handleAddonPurchase}>
              <ArrowUpCircle className="h-4 w-4" />
              Purchase {addon.name} Add-on
            </Button>
          ) : (
            <Button className="w-full gap-2" onClick={handleUpgrade}>
              <ArrowUpCircle className="h-4 w-4" />
              Upgrade Plan
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UpgradeModal;
