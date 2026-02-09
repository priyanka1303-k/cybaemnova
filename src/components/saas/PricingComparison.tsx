import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Check, X, Sparkles, Calculator, Percent } from 'lucide-react';
import { CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal, calculateYearlyTotal, YEARLY_DISCOUNT_PERCENT } from '@/lib/addonDefinitions';
import { useTenant } from '@/contexts/TenantContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useToast } from '@/hooks/use-toast';

interface PricingComparisonProps {
  userCount?: number;
  billingCycle?: 'monthly' | 'yearly';
}

const PricingComparison: React.FC<PricingComparisonProps> = ({ userCount: propUserCount, billingCycle = 'monthly' }) => {
  const { tenant, isOwner, isTrial } = useTenant();
  const { enabledAddonKeys, toggleAddon } = useFeatureAccess();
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
                  <p className="text-xs text-[hsl(var(--success))] font-medium flex items-center gap-1 mt-0.5">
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

      {/* Core Plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{CORE_PLAN.name}</CardTitle>
              <CardDescription>{CORE_PLAN.description}</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">₹{CORE_PLAN.pricePerUser.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">/ user / month</p>
              <Badge variant="default" className="mt-1">Included</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {CORE_PLAN.features.map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-[hsl(var(--success))] shrink-0" />
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Add-ons */}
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
                          <Check className="h-3.5 w-3.5 text-[hsl(var(--success))] shrink-0" />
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

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Comparison</CardTitle>
          <CardDescription>See what's included in each plan and add-on</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-3 font-medium">Plan / Add-on</th>
                <th className="text-right py-2 px-3 font-medium">Price / User / Mo</th>
                <th className="text-center py-2 px-3 font-medium">Status</th>
                <th className="text-center py-2 px-3 font-medium">Features</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b bg-muted/30">
                <td className="py-2 px-3 font-medium">{CORE_PLAN.name}</td>
                <td className="py-2 px-3 text-right">₹{CORE_PLAN.pricePerUser.toLocaleString()}</td>
                <td className="py-2 px-3 text-center"><Badge variant="default">Included</Badge></td>
                <td className="py-2 px-3 text-center">{CORE_PLAN.features.length} features</td>
              </tr>
              {ADDON_DEFINITIONS.map(addon => (
                <tr key={addon.key} className="border-b">
                  <td className="py-2 px-3">{addon.name}</td>
                  <td className="py-2 px-3 text-right">₹{addon.pricePerUser.toLocaleString()}</td>
                  <td className="py-2 px-3 text-center">
                    {selectedAddons.has(addon.key) ? <Badge variant="default">Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                  </td>
                  <td className="py-2 px-3 text-center">{addon.features.length} features</td>
                </tr>
              ))}
              <tr className="bg-primary/5 font-bold">
                <td className="py-3 px-3">Total per user / mo</td>
                <td className="py-3 px-3 text-right">
                  ₹{(CORE_PLAN.pricePerUser + Array.from(selectedAddons).reduce((s, k) => {
                    const a = ADDON_DEFINITIONS.find(d => d.key === k);
                    return s + (a?.pricePerUser || 0);
                  }, 0)).toLocaleString()}
                </td>
                <td className="py-3 px-3 text-center">{1 + selectedAddons.size} active</td>
                <td className="py-3 px-3 text-center">
                  {CORE_PLAN.features.length + Array.from(selectedAddons).reduce((s, k) => {
                    const a = ADDON_DEFINITIONS.find(d => d.key === k);
                    return s + (a?.features.length || 0);
                  }, 0)} features
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};

export default PricingComparison;
