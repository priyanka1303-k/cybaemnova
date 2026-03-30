import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Check, X, Sparkles, Calculator, Percent, Loader2, Zap, Crown, Rocket } from 'lucide-react';
import { ADDON_DEFINITIONS, calculateMonthlyTotal, calculateYearlyTotal, YEARLY_DISCOUNT_PERCENT } from '@/lib/addonDefinitions';
import { useTenant } from '@/contexts/TenantContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useDynamicPlans } from '@/hooks/useDynamicPlans';
import { useToast } from '@/hooks/use-toast';

interface PricingComparisonProps {
  userCount?: number;
  billingCycle?: 'monthly' | 'yearly';
}

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="h-5 w-5 text-blue-500" />,
  growth: <Rocket className="h-5 w-5 text-purple-500" />,
  enterprise: <Crown className="h-5 w-5 text-amber-500" />,
};

const PricingComparison: React.FC<PricingComparisonProps> = ({ userCount: propUserCount, billingCycle = 'monthly' }) => {
  const { tenant, isOwner, isTrial } = useTenant();
  const { enabledAddonKeys, toggleAddon } = useFeatureAccess();
  const { plansWithFeatures, features, loading: plansLoading } = useDynamicPlans();
  const { toast } = useToast();

  const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set(enabledAddonKeys));
  const [saving, setSaving] = useState<string | null>(null);

  const userCount = propUserCount || 1;
  const monthly = calculateMonthlyTotal(Array.from(selectedAddons), userCount);
  const yearly = calculateYearlyTotal(Array.from(selectedAddons), userCount);
  const isYearly = billingCycle === 'yearly';

  const handleToggle = async (addonKey: string) => {
    const newSet = new Set(selectedAddons);
    const enable = !newSet.has(addonKey);
    if (enable) newSet.add(addonKey); else newSet.delete(addonKey);
    setSelectedAddons(newSet);

    if (isOwner && tenant) {
      setSaving(addonKey);
      await toggleAddon(addonKey, enable);
      setSaving(null);
      toast({
        title: enable ? 'Add-on enabled' : 'Add-on disabled',
        description: enable ? 'Feature activated immediately.' : 'Feature will be disabled at next billing cycle.',
      });
    }
  };

  if (plansLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Get unique feature categories for comparison
  const categories = [...new Set(features.map(f => f.category))];

  return (
    <div className="space-y-6">
      {/* Price Calculator Summary */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Calculator className="h-6 w-6 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {isYearly ? 'Annual' : 'Monthly'} Total ({userCount} user{userCount > 1 ? 's' : ''})
                </p>
                <p className="text-3xl font-bold">
                  ₹{(isYearly ? yearly.yearlyAfterDiscount : monthly.total).toLocaleString()}
                  <span className="text-sm font-normal text-muted-foreground">{isYearly ? '/yr' : '/mo'}</span>
                </p>
                {isYearly && (
                  <p className="text-xs text-primary font-medium flex items-center gap-1 mt-0.5">
                    <Percent className="h-3 w-3" /> Save ₹{yearly.discount.toLocaleString()}/yr ({YEARLY_DISCOUNT_PERCENT}% off)
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-6 text-sm">
              <div>
                <p className="text-muted-foreground">Core CRM</p>
                <p className="font-semibold">₹{monthly.coreCost.toLocaleString()}/mo</p>
              </div>
              <div>
                <p className="text-muted-foreground">Add-ons</p>
                <p className="font-semibold">₹{monthly.addonCost.toLocaleString()}/mo</p>
              </div>
              <div>
                <p className="text-muted-foreground">Per User/mo</p>
                <p className="font-semibold">₹{(monthly.total / userCount).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Plans from DB (SSOT) */}
      {plansWithFeatures.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Plan Comparison</CardTitle>
            <CardDescription>Features included in each plan — synced from admin configuration</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium">Feature</th>
                  {plansWithFeatures.map(plan => (
                    <th key={plan.id} className="text-center py-2 px-3 font-medium">
                      <div className="flex items-center justify-center gap-1.5">
                        {planIcons[plan.plan_key]}
                        <span>{plan.plan_name}</span>
                      </div>
                      <div className="text-xs font-normal text-muted-foreground mt-0.5">
                        ₹{plan.monthly_price_per_user.toLocaleString()}/user/mo
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map(category => (
                  <React.Fragment key={category}>
                    <tr>
                      <td colSpan={plansWithFeatures.length + 1} className="py-2 px-3">
                        <span className="text-xs font-bold uppercase text-muted-foreground tracking-wider">
                          {category}
                        </span>
                      </td>
                    </tr>
                    {features
                      .filter(f => f.category === category)
                      .map(feature => (
                        <tr key={feature.id} className="border-b last:border-0">
                          <td className="py-1.5 px-3 text-sm">{feature.feature_name}</td>
                          {plansWithFeatures.map(plan => {
                            const pf = plan.features.find(f => f.id === feature.id);
                            const enabled = pf?.is_enabled || feature.is_core_feature;
                            return (
                              <td key={plan.id} className="py-1.5 px-3 text-center">
                                {enabled ? (
                                  <Check className="h-4 w-4 text-primary mx-auto" />
                                ) : (
                                  <X className="h-4 w-4 text-muted-foreground/30 mx-auto" />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Add-ons (separate from plans) */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5" /> Add-Ons
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ADDON_DEFINITIONS.map((addon) => {
            const isActive = selectedAddons.has(addon.key);
            const isSaving = saving === addon.key;
            return (
              <Card key={addon.key} className={isActive ? 'border-primary/40 bg-primary/5' : ''}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-base">{addon.name}</CardTitle>
                      <CardDescription className="text-xs mt-1">{addon.description}</CardDescription>
                    </div>
                    <div className="text-right ml-4 shrink-0">
                      <p className="text-lg font-bold">₹{addon.pricePerUser.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">/ user / mo</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1.5 mb-4">
                    {addon.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        {f.included ? (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span>{f.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="flex items-center gap-2">
                      {addon.trialIncluded && <Badge variant="outline" className="text-xs">Trial included</Badge>}
                      {isTrial && addon.trialIncluded && <Badge variant="secondary" className="text-xs">Active in trial</Badge>}
                    </div>
                    {isOwner ? (
                      <Switch checked={isActive} onCheckedChange={() => handleToggle(addon.key)} disabled={isSaving} />
                    ) : (
                      <Badge variant={isActive ? 'default' : 'secondary'}>{isActive ? 'Active' : 'Inactive'}</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PricingComparison;
