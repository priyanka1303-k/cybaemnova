import React, { useState, useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Loader2, Shield, Users, Clock, Zap, Rocket, Crown, Check, ArrowRight, Sparkles } from 'lucide-react';
import { useCountryPricing } from '@/hooks/useCountryPricing';
import { useCart } from '@/hooks/useCart';
import { useDynamicAddons } from '@/hooks/useDynamicAddons';
import CountrySelector from './CountrySelector';
import PricingCart from './PricingCart';
import AddonGrid from './AddonGrid';
import CheckoutDialog from './CheckoutDialog';

// Bundle presets defined in user spec
const BUNDLES = {
  professional: [
    'prospect_hub', 'lead_management_advanced', 'deal_management',
    'sales_forecasting', 'targets_leaderboard',
    'ai_suite', 'automation_engine',
    'marketing_hub', 'email_system', 'communication_suite',
    'analytics_suite', 'security_layer',
  ],
};

const planMeta: Record<string, { icon: React.ReactNode; gradient: string; accent: string; tagline: string }> = {
  core: {
    icon: <Zap className="h-5 w-5" />,
    gradient: 'from-blue-500/10 to-cyan-500/10',
    accent: 'text-blue-500',
    tagline: 'Get started with the essentials',
  },
  professional: {
    icon: <Rocket className="h-5 w-5" />,
    gradient: 'from-purple-500/10 to-pink-500/10',
    accent: 'text-purple-500',
    tagline: 'Most popular for growing teams',
  },
  enterprise: {
    icon: <Crown className="h-5 w-5" />,
    gradient: 'from-amber-500/10 to-orange-500/10',
    accent: 'text-amber-500',
    tagline: 'Full platform — all 48 modules',
  },
};

const GlobalPricingPage: React.FC = () => {
  const { countries, selectedCountry, selectCountry, formatPrice, loading: countryLoading } = useCountryPricing();
  const { addons, loading: addonsLoading } = useDynamicAddons();
  const cart = useCart(selectedCountry, addons);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedBundle, setSelectedBundle] = useState<string>('professional');

  const loading = countryLoading || addonsLoading;

  // Bundle pricing computed from spec totals (per-user/month)
  const bundles = useMemo(() => {
    const base = selectedCountry.base_price_per_user;
    const isINR = selectedCountry.currency === 'INR';
    return [
      {
        key: 'core',
        name: 'Core CRM',
        description: 'Leads, Contacts, Dashboard, Tasks, Notes',
        pricePerUser: base,
        addons: [] as string[],
        features: [
          'Multi-tenant CRM engine',
          'Leads & Contacts',
          'Basic Dashboard',
          'Tasks & Notes',
          'User & Role Management',
          'Calling Tracker',
        ],
      },
      {
        key: 'professional',
        name: 'Professional',
        description: 'Sales + AI + Marketing + Reports + Security',
        pricePerUser: isINR ? 4500 : Math.round(base * 3),
        addons: BUNDLES.professional,
        features: [
          'Everything in Core',
          'Prospect Hub & AI Lead Scoring',
          'Deal Management & Sub-Deals',
          'Sales Forecasting + Leaderboard',
          'AI Suite + Automation Engine',
          'Marketing Hub + Email System',
          'WhatsApp / SMS Communication',
          'Analytics Suite + Security Layer',
        ],
      },
      {
        key: 'enterprise',
        name: 'Enterprise',
        description: 'All 48 modules — full platform access',
        pricePerUser: isINR ? 7500 : Math.round(base * 5),
        addons: addons.map(a => a.addon_key),
        features: [
          'Everything in Professional',
          'Billing & Invoicing',
          'Purchase & Procurement',
          'AMC Management',
          'HR & ATS',
          'Project Management + Time Tracking',
          'IT Asset Management',
          'SaaS Admin & Tenant Controls',
          'Support, Mobile PWA & more',
        ],
      },
    ];
  }, [selectedCountry, addons]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading pricing...</span>
      </div>
    );
  }

  const monthlyMultiplier = cart.planType === 'yearly' ? (1 - selectedCountry.yearly_discount_percent / 100) : 1;

  return (
    <div className="space-y-12 max-w-7xl mx-auto">
      {/* Hero */}
      <div className="text-center space-y-4">
        <Badge variant="secondary" className="mb-2">
          <Sparkles className="h-3 w-3 mr-1" /> Transparent, Modular Pricing
        </Badge>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
          Pay only for what you use
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Start with Core CRM at a flat per-user rate, then mix-and-match modules as you scale.
        </p>
        <div className="flex items-center justify-center gap-6 pt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" /> 7-day free trial</span>
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Cancel anytime</span>
          <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> No credit card required</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 bg-muted/40 p-4 rounded-xl border">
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

      {/* Bundle Cards + Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-5">
          {bundles.map(bundle => {
            const meta = planMeta[bundle.key];
            const isPopular = bundle.key === 'professional';
            const isSelected = selectedBundle === bundle.key;
            const monthlyPrice = Math.round(bundle.pricePerUser * monthlyMultiplier);
            return (
              <Card
                key={bundle.key}
                className={`relative flex flex-col transition-all duration-300 hover:shadow-lg cursor-pointer ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary shadow-lg md:scale-[1.03]'
                    : isPopular
                    ? 'border-primary/40 ring-1 ring-primary/20 shadow-md'
                    : 'hover:border-primary/40'
                }`}
                onClick={() => {
                  setSelectedBundle(bundle.key);
                  cart.applyBundle(bundle.addons);
                }}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-primary text-primary-foreground px-4 py-1 text-xs font-semibold shadow-sm">
                      ✨ Most Popular
                    </Badge>
                  </div>
                )}

                {isSelected && (
                  <div className="absolute -top-3 right-4 z-10">
                    <Badge variant="outline" className="bg-background border-primary text-primary px-3 py-1 text-xs font-semibold">
                      <Check className="h-3 w-3 mr-1" /> Selected
                    </Badge>
                  </div>
                )}

                <CardHeader className={`pb-3 pt-6 bg-gradient-to-br ${meta.gradient} rounded-t-lg`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={meta.accent}>{meta.icon}</div>
                    <h3 className="text-lg font-bold">{bundle.name}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground">{bundle.description}</p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col pt-5 space-y-4">
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold tracking-tight">
                        {formatPrice(monthlyPrice)}
                      </span>
                      <span className="text-sm text-muted-foreground">/user/mo</span>
                    </div>
                    {cart.planType === 'yearly' && (
                      <p className="text-xs text-primary font-medium mt-1">
                        Billed annually • Save {selectedCountry.yearly_discount_percent}%
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      {meta.tagline}
                    </p>
                  </div>

                  <div className="flex-1 space-y-2 pt-2 border-t">
                    {bundle.features.map(f => (
                      <div key={f} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{f}</span>
                      </div>
                    ))}
                  </div>

                  <Button
                    className="w-full gap-2 mt-auto"
                    variant={isSelected ? 'default' : 'outline'}
                    size="lg"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedBundle(bundle.key);
                      cart.applyBundle(bundle.addons);
                      setCheckoutOpen(true);
                    }}
                  >
                    {isSelected ? `Continue with ${bundle.name}` : `Select ${bundle.name}`}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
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

      <Separator />

      {/* Add-ons Catalog */}
      <AddonGrid
        addons={addons}
        selectedAddons={cart.selectedAddons}
        formatPrice={formatPrice}
        getAddonPrice={(key) =>
          selectedCountry.addon_prices[key] ?? addons.find(a => a.addon_key === key)?.price_per_user ?? 0
        }
        onToggle={cart.toggleAddon}
      />

      {/* FAQ / Footer Note */}
      <div className="bg-muted/30 border rounded-xl p-6 text-center space-y-2">
        <h3 className="font-semibold">All plans include</h3>
        <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
          Multi-tenant data isolation, role-based access, audit logs, RBAC, mobile PWA support, and
          unlimited record storage. Plan-based access is enforced at both the UI and API level.
        </p>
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
