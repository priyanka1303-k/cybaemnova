import React, { useState } from 'react';
import PublicLayout from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Slider } from '@/components/ui/slider';
import { Check, X, ArrowRight, Percent, Zap, Globe, Shield, Users, Star, Sparkles,
  TrendingUp, Megaphone, FolderKanban, ShoppingCart, Server, UserPlus, Timer, Brain,
  MessageSquare, Headphones, Plug } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal, calculateYearlyTotal,
  YEARLY_DISCOUNT_PERCENT, getDepartmentAddons, type AddonDefinition,
} from '@/lib/addonDefinitions';

const MODULE_ICONS: Record<string, React.ElementType> = {
  sales: TrendingUp, marketing: Megaphone, delivery: FolderKanban,
  purchase: ShoppingCart, it_assets: Server, hr_people: UserPlus,
  time_tracker: Timer, intelligence: Brain, automation_workflows: Zap,
  communication_suite: MessageSquare, support_itil: Headphones,
  security_enterprise: Shield, integrations_pack: Plug,
};

const BASE_PLANS = [
  {
    name: 'Starter',
    description: 'For small teams getting started',
    priceMultiplier: 1,
    maxUsers: 10,
    highlight: false,
    badge: null,
    features: ['Core CRM', 'Up to 10 users', 'Basic reporting', 'Email support', 'Standard SLA'],
  },
  {
    name: 'Growth',
    description: 'For growing businesses',
    priceMultiplier: 1.5,
    maxUsers: 50,
    highlight: true,
    badge: 'Most Popular',
    features: ['Everything in Starter', 'Up to 50 users', 'Advanced analytics', 'Priority support', 'Custom workflows', 'API access'],
  },
  {
    name: 'Enterprise',
    description: 'For large organizations',
    priceMultiplier: 2.5,
    maxUsers: -1,
    highlight: false,
    badge: null,
    features: ['Everything in Growth', 'Unlimited users', 'Dedicated support', 'Custom SLA', 'White-label', 'SSO & SAML', 'Audit logs'],
  },
];

const PricingPage: React.FC = () => {
  const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set());
  const [userCount, setUserCount] = useState(5);
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');

  const toggleAddon = (key: string) => {
    const newSet = new Set(selectedAddons);
    if (newSet.has(key)) newSet.delete(key); else newSet.add(key);
    setSelectedAddons(newSet);
  };

  const monthly = calculateMonthlyTotal(Array.from(selectedAddons), userCount);
  const yearly = calculateYearlyTotal(Array.from(selectedAddons), userCount);
  const isYearly = cycle === 'yearly';
  const displayTotal = isYearly ? yearly.yearlyAfterDiscount : monthly.total;
  const displayMonthly = isYearly ? Math.round(yearly.yearlyAfterDiscount / 12) : monthly.total;

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="relative max-w-5xl mx-auto text-center pt-20 pb-14 px-4">
          <Badge variant="secondary" className="mb-4 gap-1.5 px-4 py-1.5 text-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Flexible Modular Pricing
          </Badge>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
            AI-Powered Business<br />Operating System
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Pay only for what you need. Start with a base plan and add powerful modules as your business grows.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Button size="lg" asChild className="gap-2 px-8 h-12 text-base">
              <Link to="/register"><Zap className="h-4 w-4" /> Start Free Trial</Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="gap-2 px-8 h-12 text-base">
              <Link to="/contact"><Globe className="h-4 w-4" /> Book a Demo</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Billing Toggle */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
        <div className="flex items-center justify-center gap-4 mb-8">
          <ToggleGroup type="single" value={cycle} onValueChange={(v) => v && setCycle(v as 'monthly' | 'yearly')} className="bg-muted/50 p-1 rounded-lg">
            <ToggleGroupItem value="monthly" className="text-sm px-6 rounded-md data-[state=on]:bg-background data-[state=on]:shadow-sm">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="yearly" className="text-sm px-6 rounded-md data-[state=on]:bg-background data-[state=on]:shadow-sm">
              Yearly
              <Badge variant="default" className="ml-2 text-[10px] bg-primary/90">-{YEARLY_DISCOUNT_PERCENT}%</Badge>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {/* Base Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {BASE_PLANS.map((plan) => {
            const price = Math.round(CORE_PLAN.pricePerUser * plan.priceMultiplier);
            const yearlyPrice = Math.round(price * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100));
            return (
              <Card
                key={plan.name}
                className={`relative transition-all hover:shadow-lg ${plan.highlight
                  ? 'border-primary shadow-lg ring-1 ring-primary/20 scale-[1.02]'
                  : 'hover:border-primary/30'}`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="px-4 py-1 gap-1">
                      <Star className="h-3 w-3" /> {plan.badge}
                    </Badge>
                  </div>
                )}
                <CardHeader className="pb-4 pt-8">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="pt-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold">
                        ₹{isYearly ? Math.round(yearlyPrice / 12).toLocaleString() : price.toLocaleString()}
                      </span>
                      <span className="text-muted-foreground text-sm">/user/mo</span>
                    </div>
                    {isYearly && (
                      <p className="text-xs text-primary mt-1 flex items-center gap-1">
                        <Percent className="h-3 w-3" />
                        Billed ₹{yearlyPrice.toLocaleString()}/year
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {plan.maxUsers === -1 ? 'Unlimited users' : `Up to ${plan.maxUsers} users`}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                  <Button className="w-full mt-4" variant={plan.highlight ? 'default' : 'outline'} asChild>
                    <Link to="/register">
                      {plan.name === 'Enterprise' ? 'Contact Sales' : 'Start Free Trial'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Add-Ons Section */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <Badge variant="outline" className="mb-3">Add-On Modules</Badge>
            <h2 className="text-3xl font-bold mb-2">Build Your Perfect Stack</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Select modules to see your total price. Toggle to add or remove from your plan.
            </p>
          </div>

          {/* Department modules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {getDepartmentAddons().map(addon => {
              const Icon = MODULE_ICONS[addon.key] || Zap;
              const isSelected = selectedAddons.has(addon.key);
              return (
                <Card
                  key={addon.key}
                  className={`cursor-pointer transition-all hover:shadow-md group ${isSelected
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'hover:border-primary/30'}`}
                  onClick={() => toggleAddon(addon.key)}
                >
                  <CardContent className="pt-5 pb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant={isSelected ? 'default' : 'outline'} className="text-xs">
                        {isSelected ? '✓ Added' : `₹${addon.pricePerUser}`}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-sm mb-1">{addon.name}</h3>
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{addon.description}</p>
                    <div className="space-y-1">
                      {addon.features.slice(0, 3).map(f => (
                        <div key={f.label} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Check className="h-3 w-3 text-primary shrink-0" />
                          <span className="truncate">{f.label}</span>
                        </div>
                      ))}
                    </div>
                    {addon.trialIncluded && (
                      <Badge variant="secondary" className="mt-3 text-[10px]">Free in trial</Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Integration / Security addons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ADDON_DEFINITIONS.filter(a => a.category !== 'department').map(addon => {
              const Icon = MODULE_ICONS[addon.key] || Zap;
              const isSelected = selectedAddons.has(addon.key);
              return (
                <Card
                  key={addon.key}
                  className={`cursor-pointer transition-all hover:shadow-md ${isSelected
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'hover:border-primary/30'}`}
                  onClick={() => toggleAddon(addon.key)}
                >
                  <CardContent className="pt-4 pb-3 flex items-center gap-4">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isSelected
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-sm">{addon.name}</h3>
                        <Badge variant={isSelected ? 'default' : 'outline'} className="text-[10px] ml-2 shrink-0">
                          {isSelected ? '✓' : `+₹${addon.pricePerUser}`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{addon.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Pricing Calculator */}
        <Card className="mb-16 border-primary/20 bg-gradient-to-br from-card to-primary/[0.02]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Pricing Calculator
            </CardTitle>
            <CardDescription>Adjust team size and see your total</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Team Size</span>
                <Badge variant="outline" className="text-sm font-mono">{userCount} users</Badge>
              </div>
              <Slider
                value={[userCount]}
                onValueChange={(v) => setUserCount(v[0])}
                min={1} max={100} step={1}
                className="py-2"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 user</span>
                <span>100 users</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Core CRM</p>
                <p className="text-xl font-bold">₹{monthly.coreCost.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">/month</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Add-ons ({selectedAddons.size})</p>
                <p className="text-xl font-bold">₹{monthly.addonCost.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">/month</p>
              </div>
              <div className="p-4 rounded-lg bg-primary/10 text-center border border-primary/20">
                <p className="text-xs text-primary mb-1 font-medium">Total</p>
                <p className="text-2xl font-extrabold text-primary">₹{displayMonthly.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">/month</p>
                {isYearly && (
                  <p className="text-[10px] text-primary mt-1">Save ₹{yearly.discount.toLocaleString()}/yr</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sticky CTA */}
        <div className="sticky bottom-4 z-40">
          <Card className="bg-card/95 backdrop-blur-md border-primary/20 shadow-2xl">
            <CardContent className="py-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Core + {selectedAddons.size} add-on{selectedAddons.size !== 1 ? 's' : ''} • {userCount} user{userCount > 1 ? 's' : ''} • {cycle}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-extrabold">
                      ₹{displayMonthly.toLocaleString()}
                      <span className="text-sm font-normal text-muted-foreground">/month</span>
                    </p>
                    {isYearly && (
                      <p className="text-sm text-primary font-medium flex items-center gap-1">
                        <Percent className="h-3 w-3" /> Save ₹{yearly.discount.toLocaleString()}/yr
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" size="lg" asChild>
                    <Link to="/contact">Book Demo</Link>
                  </Button>
                  <Button size="lg" asChild className="gap-2">
                    <Link to="/register">Start Free Trial <ArrowRight className="h-4 w-4" /></Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};

export default PricingPage;
