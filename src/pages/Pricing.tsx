import React, { useState } from 'react';
import PublicLayout from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Check, X, ArrowRight, Percent } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal, calculateYearlyTotal,
  YEARLY_DISCOUNT_PERCENT
} from '@/lib/addonDefinitions';

const PricingPage: React.FC = () => {
  const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set());
  const [userCount, setUserCount] = useState(5);
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');

  const toggleAddon = (key: string) => {
    const newSet = new Set(selectedAddons);
    if (newSet.has(key)) newSet.delete(key); else newSet.add(key);
    setSelectedAddons(newSet);
  };

  const monthly = calculateMonthlyTotal(Array.from(selectedAddons), userCount);
  const yearly = calculateYearlyTotal(Array.from(selectedAddons), userCount);
  const isYearly = cycle === 'yearly';
  const displayTotal = isYearly ? yearly.yearlyAfterDiscount : monthly.total;

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="text-center pt-16 pb-10 px-4">
        <Badge variant="outline" className="mb-4">Pricing</Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-3">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Start with Core CRM at ₹1,999/user/month. Add powerful modules as your team grows.
          7-day free trial on all plans.
        </p>

        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <ToggleGroup type="single" value={cycle} onValueChange={(v) => v && setCycle(v as 'monthly' | 'yearly')}>
            <ToggleGroupItem value="monthly" className="text-sm px-6">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="yearly" className="text-sm px-6">
              Yearly
              <Badge variant="secondary" className="ml-2 text-xs">Save {YEARLY_DISCOUNT_PERCENT}%</Badge>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {/* User count selector */}
        <div className="flex items-center justify-center gap-3">
          <span className="text-sm text-muted-foreground">Team size:</span>
          {[1, 5, 10, 25, 50].map(n => (
            <Button key={n} variant={userCount === n ? 'default' : 'outline'} size="sm" onClick={() => setUserCount(n)}>
              {n}
            </Button>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        {/* Core Plan */}
        <Card className="mb-8 border-primary/30 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <Badge className="mb-2">Base Plan — Always Included</Badge>
                <CardTitle className="text-2xl">{CORE_PLAN.name}</CardTitle>
                <CardDescription>{CORE_PLAN.description}</CardDescription>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold">
                  ₹{CORE_PLAN.pricePerUser.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">/ user / month</p>
                {isYearly && (
                  <p className="text-xs text-[hsl(var(--success))] font-medium mt-1">
                    {YEARLY_DISCOUNT_PERCENT}% off with yearly billing
                  </p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {CORE_PLAN.features.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-[hsl(var(--success))] shrink-0" />
                  <span>{f.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Add-ons */}
        <h2 className="text-2xl font-bold mb-6">Optional Add-Ons</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {ADDON_DEFINITIONS.map(addon => {
            const isSelected = selectedAddons.has(addon.key);
            return (
              <Card
                key={addon.key}
                className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? 'border-primary ring-1 ring-primary/30' : ''}`}
                onClick={() => toggleAddon(addon.key)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-sm font-semibold">{addon.name}</CardTitle>
                    <Badge variant={isSelected ? 'default' : 'outline'} className="shrink-0 ml-2">
                      {isSelected ? 'Selected' : `₹${addon.pricePerUser}`}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">{addon.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1.5">
                    {addon.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Check className="h-3 w-3 text-[hsl(var(--success))]" />
                        <span>{f.label}</span>
                      </div>
                    ))}
                  </div>
                  {addon.trialIncluded && (
                    <Badge variant="secondary" className="mt-3 text-xs">Included in trial</Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Add-on Price Table */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle>Add-On Price Summary</CardTitle>
            <CardDescription>Per user, per month pricing</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium">Add-On</th>
                  <th className="text-right py-2 px-3 font-medium">Price / User / Month</th>
                  <th className="text-center py-2 px-3 font-medium">Trial</th>
                  <th className="text-center py-2 px-3 font-medium">Selected</th>
                </tr>
              </thead>
              <tbody>
                {ADDON_DEFINITIONS.map(addon => (
                  <tr key={addon.key} className="border-b hover:bg-muted/20 cursor-pointer" onClick={() => toggleAddon(addon.key)}>
                    <td className="py-2.5 px-3 font-medium">{addon.name}</td>
                    <td className="py-2.5 px-3 text-right">₹{addon.pricePerUser.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-center">
                      {addon.trialIncluded ? <Check className="h-4 w-4 text-[hsl(var(--success))] inline" /> : <X className="h-4 w-4 text-muted-foreground inline" />}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {selectedAddons.has(addon.key) ? <Check className="h-4 w-4 text-primary inline" /> : <X className="h-4 w-4 text-muted-foreground/40 inline" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Comparison Table */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle>Feature Comparison</CardTitle>
            <CardDescription>Core Plan vs Add-Ons</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card z-10">
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium min-w-[200px]">Feature</th>
                  <th className="text-center py-2 px-3 font-medium">Core CRM</th>
                  {ADDON_DEFINITIONS.map(a => (
                    <th key={a.key} className="text-center py-2 px-3 font-medium text-xs min-w-[100px]">
                      {a.name.split(' ').slice(0, 2).join(' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CORE_PLAN.features.map((f, i) => (
                  <tr key={`core-${i}`} className="border-b">
                    <td className="py-2 px-3 text-muted-foreground">{f.label}</td>
                    <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-[hsl(var(--success))] inline" /></td>
                    {ADDON_DEFINITIONS.map(a => (
                      <td key={a.key} className="py-2 px-3 text-center"><span className="text-muted-foreground/30">—</span></td>
                    ))}
                  </tr>
                ))}
                {ADDON_DEFINITIONS.map(addon =>
                  addon.features.map((f, i) => (
                    <tr key={`${addon.key}-${i}`} className="border-b">
                      <td className="py-2 px-3 text-muted-foreground">{f.label}</td>
                      <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-muted-foreground/30 inline" /></td>
                      {ADDON_DEFINITIONS.map(a => (
                        <td key={a.key} className="py-2 px-3 text-center">
                          {a.key === addon.key ? <Check className="h-4 w-4 text-[hsl(var(--success))] inline" /> : <span className="text-muted-foreground/30">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
                <tr className="bg-muted/30 font-bold">
                  <td className="py-3 px-3">Price / User / Mo</td>
                  <td className="py-3 px-3 text-center">₹{CORE_PLAN.pricePerUser.toLocaleString()}</td>
                  {ADDON_DEFINITIONS.map(a => (
                    <td key={a.key} className="py-3 px-3 text-center text-xs">+₹{a.pricePerUser.toLocaleString()}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Sticky CTA */}
        <Card className="sticky bottom-4 bg-card/95 backdrop-blur border-primary/20 shadow-xl">
          <CardContent className="py-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  Core + {selectedAddons.size} add-on{selectedAddons.size !== 1 ? 's' : ''} • {userCount} user{userCount > 1 ? 's' : ''} • {cycle}
                </p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold">
                    ₹{displayTotal.toLocaleString()}
                    <span className="text-sm font-normal text-muted-foreground">{isYearly ? '/year' : '/month'}</span>
                  </p>
                  {isYearly && (
                    <p className="text-sm text-[hsl(var(--success))] font-medium flex items-center gap-1">
                      <Percent className="h-3 w-3" /> Save ₹{yearly.discount.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" asChild>
                  <Link to="/features">Compare Plans</Link>
                </Button>
                <Button size="lg" asChild>
                  <Link to="/register">Start Free Trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
};

export default PricingPage;
