import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useTenant } from '@/contexts/TenantContext';
import { useSubscriptionEnforcement } from '@/hooks/useSubscriptionEnforcement';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowUpCircle, ArrowDownCircle, CheckCircle, AlertTriangle, Loader2, Zap, Crown, Rocket
} from 'lucide-react';

interface Plan {
  id: string;
  plan_key: string;
  plan_name: string;
  description: string | null;
  monthly_price_per_user: number;
  yearly_price_per_user: number;
  max_users: number;
  is_active: boolean;
  display_order: number;
}

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="h-5 w-5 text-blue-500" />,
  growth: <Rocket className="h-5 w-5 text-purple-500" />,
  enterprise: <Crown className="h-5 w-5 text-amber-500" />,
};

interface Props {
  billingCycle: 'monthly' | 'yearly';
  userCount: number;
}

const UpgradeDowngradeSection: React.FC<Props> = ({ billingCycle, userCount }) => {
  const { tenant, subscription, refreshTenant, isOwner } = useTenant();
  const { checkDowngradeEligibility, planInfo, refetch: refetchPlanFeatures } = useSubscriptionEnforcement();
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [downgradeWarnings, setDowngradeWarnings] = useState<string[]>([]);
  const [paymentGateway, setPaymentGateway] = useState<'stripe' | 'razorpay'>('stripe');

  const currentPlanKey = planInfo?.plan_key || subscription?.plan_name || tenant?.plan || 'starter';

  useEffect(() => {
    const fetchPlans = async () => {
      const { data } = await supabase
        .from('plans_master')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      setPlans((data || []) as unknown as Plan[]);
      setLoading(false);
    };
    fetchPlans();
  }, []);

  const handlePlanSelect = async (planKey: string) => {
    if (planKey === currentPlanKey) return;

    const currentPlan = plans.find(p => p.plan_key === currentPlanKey);
    const targetPlan = plans.find(p => p.plan_key === planKey);
    if (!currentPlan || !targetPlan) return;

    setSelectedPlan(planKey);

    // Check if downgrade
    if (targetPlan.display_order < currentPlan.display_order) {
      const eligibility = await checkDowngradeEligibility(planKey);
      if (eligibility && !eligibility.allowed) {
        setDowngradeWarnings(eligibility.warnings || ['Downgrade not possible with current usage.']);
      } else {
        setDowngradeWarnings([]);
      }
    } else {
      setDowngradeWarnings([]);
    }

    setConfirmDialog(true);
  };

  const handleConfirmChange = async () => {
    if (!selectedPlan || !tenant) return;
    setProcessing(true);

    try {
      const targetPlan = plans.find(p => p.plan_key === selectedPlan);
      if (!targetPlan) throw new Error('Plan not found');

      const currentPlan = plans.find(p => p.plan_key === currentPlanKey);
      const isUpgrade = targetPlan.display_order > (currentPlan?.display_order ?? 0);

      const { data, error } = await supabase.functions.invoke('saas-subscribe', {
        body: {
          tenantId: tenant.id,
          planKey: selectedPlan,
          planId: targetPlan.id,
          users: userCount,
          billingInterval: billingCycle,
          action: isUpgrade ? 'upgrade' : 'downgrade',
          gateway: paymentGateway,
        },
      });

      if (error || data?.error) {
        toast({ title: 'Error', description: data?.error || error?.message, variant: 'destructive' });
      } else if (data?.url) {
        // Redirect to payment gateway
        window.location.href = data.url;
      } else {
        toast({
121:           title: isUpgrade ? 'Plan Upgraded!' : 'Downgrade Scheduled',
122:           description: isUpgrade
123:             ? `You're now on the ${targetPlan.plan_name} plan.`
124:             : `Your plan will change to ${targetPlan.plan_name} at the next billing cycle.`,
125:         });
        // Refresh tenant data + plan features + addon cache
        await refreshTenant();
        await refetchPlanFeatures();
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
      setConfirmDialog(false);
      setSelectedPlan(null);
    }
  };

  if (loading) return null;

  const selectedPlanObj = plans.find(p => p.plan_key === selectedPlan);
  const currentPlanObj = plans.find(p => p.plan_key === currentPlanKey);
  const isUpgrade = selectedPlanObj && currentPlanObj
    ? selectedPlanObj.display_order > currentPlanObj.display_order
    : true;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpCircle className="h-5 w-5" /> Change Plan
          </CardTitle>
          <CardDescription>Upgrade for more features or downgrade to reduce costs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map(plan => {
              const isCurrent = plan.plan_key === currentPlanKey;
              const price = billingCycle === 'yearly' ? plan.yearly_price_per_user : plan.monthly_price_per_user;
              const isHigher = plan.display_order > (currentPlanObj?.display_order ?? 0);

              return (
                <Card
                  key={plan.id}
                  className={`relative cursor-pointer transition-all hover:shadow-md ${
                    isCurrent ? 'border-primary ring-2 ring-primary/20' : 'hover:border-primary/40'
                  }`}
                  onClick={() => !isCurrent && isOwner && handlePlanSelect(plan.plan_key)}
                >
                  {isCurrent && (
                    <Badge className="absolute -top-2 right-3 text-xs">Current Plan</Badge>
                  )}
                  <CardContent className="pt-6 pb-4 space-y-3">
                    <div className="flex items-center gap-2">
                      {planIcons[plan.plan_key] || <Zap className="h-5 w-5" />}
                      <h3 className="font-semibold text-lg capitalize">{plan.plan_name}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                    <div className="text-2xl font-bold">
                      ₹{price.toLocaleString()}
                      <span className="text-sm font-normal text-muted-foreground">/user/mo</span>
                    </div>
                    <Separator />
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>Up to {plan.max_users} users</p>
                    </div>
                    {!isCurrent && isOwner && (
                      <Button
                        variant={isHigher ? 'default' : 'outline'}
                        size="sm"
                        className="w-full gap-1"
                      >
                        {isHigher ? (
                          <><ArrowUpCircle className="h-3.5 w-3.5" /> Upgrade</>
                        ) : (
                          <><ArrowDownCircle className="h-3.5 w-3.5" /> Downgrade</>
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Confirm Dialog */}
      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isUpgrade ? <ArrowUpCircle className="h-5 w-5 text-primary" /> : <ArrowDownCircle className="h-5 w-5 text-amber-500" />}
              {isUpgrade ? 'Upgrade Plan' : 'Downgrade Plan'}
            </DialogTitle>
            <DialogDescription>
              {isUpgrade
                ? `Upgrade to ${selectedPlanObj?.plan_name} — changes take effect immediately.`
                : `Downgrade to ${selectedPlanObj?.plan_name} — changes apply at next billing cycle.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Downgrade warnings */}
            {downgradeWarnings.length > 0 && (
              <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 space-y-1">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4" /> Warnings
                </p>
                {downgradeWarnings.map((w, i) => (
                  <p key={i} className="text-xs text-amber-600 dark:text-amber-500">• {w}</p>
                ))}
              </div>
            )}

            {/* Price summary */}
            {selectedPlanObj && (
              <div className="p-3 rounded-lg border bg-muted/30 space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{selectedPlanObj.plan_name} × {userCount} users</span>
                  <span className="font-medium">
                    ₹{((billingCycle === 'yearly' ? selectedPlanObj.yearly_price_per_user : selectedPlanObj.monthly_price_per_user) * userCount).toLocaleString()}
                    /{billingCycle === 'yearly' ? 'yr' : 'mo'}
                  </span>
                </div>
                {isUpgrade && (
                  <p className="text-xs text-muted-foreground">
                    Prorated amount will be calculated at checkout.
                  </p>
                )}
              </div>
            )}

            {/* Payment Gateway Selection (for upgrades) */}
            {isUpgrade && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Payment Method</Label>
                <RadioGroup value={paymentGateway} onValueChange={(v) => setPaymentGateway(v as any)}>
                  <div className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/30">
                    <RadioGroupItem value="stripe" id="stripe" />
                    <Label htmlFor="stripe" className="flex-1 cursor-pointer">
                      <span className="font-medium">Stripe</span>
                      <span className="text-xs text-muted-foreground ml-2">International cards, wallets</span>
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-muted/30">
                    <RadioGroupItem value="razorpay" id="razorpay" />
                    <Label htmlFor="razorpay" className="flex-1 cursor-pointer">
                      <span className="font-medium">Razorpay</span>
                      <span className="text-xs text-muted-foreground ml-2">UPI, Netbanking, Indian cards</span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog(false)}>Cancel</Button>
            <Button
              onClick={handleConfirmChange}
              disabled={processing || (downgradeWarnings.length > 0 && !isUpgrade)}
              variant={isUpgrade ? 'default' : 'outline'}
            >
              {processing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isUpgrade ? 'Proceed to Payment' : 'Schedule Downgrade'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default UpgradeDowngradeSection;
