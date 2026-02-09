import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, ArrowRight } from 'lucide-react';
import { CORE_PLAN, ADDON_DEFINITIONS, calculateMonthlyTotal } from '@/lib/addonDefinitions';
import { useNavigate } from 'react-router-dom';

/**
 * Public pricing page shown to visitors before registration
 */
const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set());
  const [userCount, setUserCount] = useState(5);

  const toggleAddon = (key: string) => {
    const newSet = new Set(selectedAddons);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setSelectedAddons(newSet);
  };

  const { total } = calculateMonthlyTotal(Array.from(selectedAddons), userCount);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <div className="text-center py-16 px-4">
        <Badge variant="outline" className="mb-4">Pricing</Badge>
        <h1 className="text-4xl font-bold mb-3">
          Pay only for what you use
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Start with Core CRM at ₹1,999/user/month. Add powerful modules as your team grows.
          7-day free trial on all plans.
        </p>

        {/* User count selector */}
        <div className="flex items-center justify-center gap-4 mt-8">
          <span className="text-sm text-muted-foreground">Team size:</span>
          {[1, 5, 10, 25, 50].map(n => (
            <Button
              key={n}
              variant={userCount === n ? 'default' : 'outline'}
              size="sm"
              onClick={() => setUserCount(n)}
            >
              {n} user{n > 1 ? 's' : ''}
            </Button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-16">
        {/* Core Plan Hero */}
        <Card className="mb-8 border-primary/30 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <Badge className="mb-2">Base Plan</Badge>
                <CardTitle className="text-2xl">{CORE_PLAN.name}</CardTitle>
                <CardDescription>{CORE_PLAN.description}</CardDescription>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold">₹{(CORE_PLAN.pricePerUser * userCount).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">/ month for {userCount} users</p>
                <p className="text-xs text-muted-foreground">₹{CORE_PLAN.pricePerUser.toLocaleString()} per user</p>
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

        {/* Add-ons Grid */}
        <h2 className="text-2xl font-bold mb-6">Optional Add-Ons</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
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
                      {isSelected ? 'Selected' : `+₹${addon.pricePerUser}`}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">{addon.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1">
                    {addon.features.slice(0, 3).map((f, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Check className="h-3 w-3 text-[hsl(var(--success))]" />
                        <span>{f.label}</span>
                      </div>
                    ))}
                    {addon.features.length > 3 && (
                      <p className="text-xs text-muted-foreground">+{addon.features.length - 3} more</p>
                    )}
                  </div>
                  {addon.trialIncluded && (
                    <Badge variant="secondary" className="mt-3 text-xs">Included in trial</Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Sticky CTA */}
        <Card className="sticky bottom-4 bg-card/95 backdrop-blur border-primary/20 shadow-xl">
          <CardContent className="py-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  Core + {selectedAddons.size} add-on{selectedAddons.size !== 1 ? 's' : ''} • {userCount} user{userCount > 1 ? 's' : ''}
                </p>
                <p className="text-2xl font-bold">
                  ₹{total.toLocaleString()}<span className="text-sm font-normal text-muted-foreground">/month</span>
                </p>
              </div>
              <Button size="lg" onClick={() => navigate('/register')}>
                Start Free Trial <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PricingPage;
