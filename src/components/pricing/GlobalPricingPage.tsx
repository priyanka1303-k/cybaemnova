import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Check, Sparkles, Loader2, Zap, Crown, Rocket } from 'lucide-react';
import { useCountryPricing } from '@/hooks/useCountryPricing';
import { useCart } from '@/hooks/useCart';
import { useDynamicPlans } from '@/hooks/useDynamicPlans';
import { ADDON_DEFINITIONS } from '@/lib/addonDefinitions';
import CountrySelector from './CountrySelector';
import PricingCart from './PricingCart';
import CheckoutDialog from './CheckoutDialog';

const planIcons: Record<string, React.ReactNode> = {
  starter: <Zap className="h-5 w-5 text-blue-500" />,
  growth: <Rocket className="h-5 w-5 text-purple-500" />,
  enterprise: <Crown className="h-5 w-5 text-amber-500" />,
};

const GlobalPricingPage: React.FC = () => {
  const { countries, selectedCountry, selectCountry, formatPrice, loading: countryLoading } = useCountryPricing();
  const { plansWithFeatures, loading: plansLoading } = useDynamicPlans();
  const cart = useCart(selectedCountry);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const loading = countryLoading || plansLoading;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold">Simple, Transparent Pricing</h2>
          <p className="text-muted-foreground">Choose your country for local pricing. No hidden fees.</p>
        </div>
        <CountrySelector
          countries={countries}
          selected={selectedCountry.country_code}
          onSelect={selectCountry}
        />
      </div>

      {/* Plan Toggle & User Count */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 bg-muted/50 p-4 rounded-lg">
        <div className="flex items-center gap-3">
          <Label className="text-sm">Monthly</Label>
          <Switch
            checked={cart.planType === 'yearly'}
            onCheckedChange={checked => cart.setPlanType(checked ? 'yearly' : 'monthly')}
          />
          <Label className="text-sm">
            Yearly
            <Badge variant="secondary" className="ml-2 text-xs">
              Save {selectedCountry.yearly_discount_percent}%
            </Badge>
          </Label>
        </div>
        <div className="flex items-center gap-3 flex-1">
          <Label className="text-sm whitespace-nowrap">Users: {cart.userCount}</Label>
          <Slider
            value={[cart.userCount]}
            onValueChange={([v]) => cart.setUserCount(v)}
            min={1}
            max={100}
            step={1}
            className="flex-1 max-w-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plans from DB */}
        <div className="lg:col-span-2 space-y-6">
          {/* Dynamic Plan Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plansWithFeatures.map(plan => {
              const price = cart.planType === 'yearly'
                ? plan.yearly_price_per_user
                : plan.monthly_price_per_user;
              const isPopular = plan.plan_key === 'growth';

              return (
                <Card
                  key={plan.id}
                  className={`relative ${isPopular ? 'border-primary ring-1 ring-primary/20' : ''}`}
                >
                  {isPopular && (
                    <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs bg-primary text-primary-foreground">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      {planIcons[plan.plan_key] || <Zap className="h-5 w-5" />}
                      <CardTitle className="text-base">{plan.plan_name}</CardTitle>
                    </div>
                    <CardDescription className="text-xs">{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <span className="text-2xl font-bold">
                        {formatPrice(price)}
                      </span>
                      <span className="text-xs text-muted-foreground">/user/mo</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Up to {plan.max_users} users
                    </div>
                    <div className="space-y-1.5 pt-2 border-t">
                      {plan.features
                        .filter(f => f.is_enabled)
                        .slice(0, 6)
                        .map(f => (
                          <div key={f.id} className="flex items-center gap-2 text-xs">
                            <Check className="h-3 w-3 text-primary flex-shrink-0" />
                            <span>{f.feature_name}</span>
                          </div>
                        ))}
                      {plan.features.filter(f => f.is_enabled).length > 6 && (
                        <p className="text-xs text-muted-foreground">
                          +{plan.features.filter(f => f.is_enabled).length - 6} more features
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Add-on Modules (separate from plans) */}
          <h3 className="text-lg font-semibold flex items-center gap-2 pt-4">
            <Sparkles className="h-5 w-5" /> Add-on Modules
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ADDON_DEFINITIONS.map(addon => {
              const price = selectedCountry.addon_prices[addon.key] || 0;
              const isSelected = cart.selectedAddons.includes(addon.key);

              return (
                <Card
                  key={addon.key}
                  className={`cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary ring-1 ring-primary/20'
                      : 'hover:border-primary/30'
                  }`}
                  onClick={() => cart.toggleAddon(addon.key)}
                >
                  <CardContent className="pt-4 pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-sm">{addon.name}</h4>
                          {addon.trialIncluded && (
                            <Badge variant="secondary" className="text-xs">Trial</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {addon.description}
                        </p>
                      </div>
                      <div className="text-right ml-3">
                        <div className="font-bold text-sm">
                          {formatPrice(price)}
                        </div>
                        <div className="text-xs text-muted-foreground">/user/mo</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {addon.features.slice(0, 3).map(f => (
                        <Badge key={f.label} variant="outline" className="text-xs font-normal">
                          {f.label}
                        </Badge>
                      ))}
                    </div>
                    {isSelected && (
                      <Badge className="mt-2 bg-primary text-primary-foreground text-xs">
                        ✓ Added to plan
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div>
          <PricingCart
            items={cart.cartItems}
            userCount={cart.userCount}
            planType={cart.planType}
            totals={cart.totals}
            formatPrice={formatPrice}
            currencySymbol={selectedCountry.currency_symbol}
            onRemoveAddon={cart.toggleAddon}
            onCheckout={() => setCheckoutOpen(true)}
          />
        </div>
      </div>

      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        items={cart.cartItems}
        totals={cart.totals}
        userCount={cart.userCount}
        planType={cart.planType}
        countryCode={selectedCountry.country_code}
        currency={selectedCountry.currency}
        currencySymbol={selectedCountry.currency_symbol}
        paymentGateway={selectedCountry.payment_gateway}
        formatPrice={formatPrice}
      />
    </div>
  );
};

export default GlobalPricingPage;
