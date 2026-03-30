import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Loader2, Shield, Users, Clock } from 'lucide-react';
import { useCountryPricing } from '@/hooks/useCountryPricing';
import { useCart } from '@/hooks/useCart';
import { useDynamicPlans } from '@/hooks/useDynamicPlans';
import { ADDON_DEFINITIONS } from '@/lib/addonDefinitions';
import CountrySelector from './CountrySelector';
import PricingCart from './PricingCart';
import PlanCard from './PlanCard';
import AddonGrid from './AddonGrid';
import FeatureComparisonTable from './FeatureComparisonTable';
import CheckoutDialog from './CheckoutDialog';

const GlobalPricingPage: React.FC = () => {
  const { countries, selectedCountry, selectCountry, formatPrice, getAddonPrice, loading: countryLoading } = useCountryPricing();
  const { plansWithFeatures, features, loading: plansLoading } = useDynamicPlans();
  const cart = useCart(selectedCountry);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [showComparison, setShowComparison] = useState(false);

  const loading = countryLoading || plansLoading;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading pricing...</span>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-7xl mx-auto">
      {/* Hero Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Choose the plan that fits your team. Scale as you grow. No hidden fees.
        </p>

        {/* Trust badges */}
        <div className="flex items-center justify-center gap-6 pt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" /> 7-day free trial
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Cancel anytime
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> No credit card required
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 bg-muted/50 p-4 rounded-xl border">
        <div className="flex items-center gap-3">
          <Label className="text-sm font-medium">Monthly</Label>
          <Switch
            checked={cart.planType === 'yearly'}
            onCheckedChange={checked => cart.setPlanType(checked ? 'yearly' : 'monthly')}
          />
          <Label className="text-sm font-medium">
            Yearly
            <Badge variant="secondary" className="ml-2 text-xs bg-primary/10 text-primary">
              Save {selectedCountry.yearly_discount_percent}%
            </Badge>
          </Label>
        </div>

        <Separator orientation="vertical" className="h-6 hidden sm:block" />

        <div className="flex items-center gap-3">
          <Label className="text-sm whitespace-nowrap font-medium">
            Team size: <span className="text-primary font-bold">{cart.userCount}</span>
          </Label>
          <Slider
            value={[cart.userCount]}
            onValueChange={([v]) => cart.setUserCount(v)}
            min={1}
            max={100}
            step={1}
            className="w-40"
          />
        </div>

        <Separator orientation="vertical" className="h-6 hidden sm:block" />

        <CountrySelector
          countries={countries}
          selected={selectedCountry.country_code}
          onSelect={selectCountry}
        />
      </div>

      {/* Plan Cards + Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plansWithFeatures.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isPopular={plan.plan_key === 'growth'}
                planType={cart.planType}
                formatPrice={formatPrice}
                yearlyDiscount={selectedCountry.yearly_discount_percent}
                onSelect={() => setCheckoutOpen(true)}
              />
            ))}
          </div>

          {/* Compare link */}
          <div className="text-center mt-6">
            <button
              className="text-sm text-primary hover:underline font-medium"
              onClick={() => setShowComparison(!showComparison)}
            >
              {showComparison ? 'Hide' : 'Compare all'} plan features →
            </button>
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="lg:col-span-1">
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

      {/* Feature Comparison (collapsible) */}
      {showComparison && (
        <FeatureComparisonTable plans={plansWithFeatures} features={features} />
      )}

      <Separator />

      {/* Add-ons Section */}
      <AddonGrid
        addons={ADDON_DEFINITIONS}
        selectedAddons={cart.selectedAddons}
        formatPrice={formatPrice}
        getAddonPrice={(key) => selectedCountry.addon_prices[key] || 0}
        onToggle={cart.toggleAddon}
      />

      {/* Checkout */}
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
