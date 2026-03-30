import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Zap, Rocket, Crown, ArrowRight } from 'lucide-react';
import { PlanWithFeatures } from '@/hooks/useDynamicPlans';

interface PlanCardProps {
  plan: PlanWithFeatures;
  isPopular?: boolean;
  isCurrent?: boolean;
  planType: 'monthly' | 'yearly';
  formatPrice: (amount: number) => string;
  yearlyDiscount: number;
  onSelect: (planKey: string) => void;
}

const planMeta: Record<string, { icon: React.ReactNode; gradient: string; accent: string }> = {
  starter: {
    icon: <Zap className="h-5 w-5" />,
    gradient: 'from-blue-500/10 to-cyan-500/10',
    accent: 'text-blue-500',
  },
  growth: {
    icon: <Rocket className="h-5 w-5" />,
    gradient: 'from-purple-500/10 to-pink-500/10',
    accent: 'text-purple-500',
  },
  enterprise: {
    icon: <Crown className="h-5 w-5" />,
    gradient: 'from-amber-500/10 to-orange-500/10',
    accent: 'text-amber-500',
  },
};

const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  isPopular,
  isCurrent,
  planType,
  formatPrice,
  yearlyDiscount,
  onSelect,
}) => {
  const meta = planMeta[plan.plan_key] || planMeta.starter;
  const price = planType === 'yearly' ? plan.yearly_price_per_user : plan.monthly_price_per_user;
  const monthlyEquiv = planType === 'yearly'
    ? Math.round(plan.yearly_price_per_user * (1 - yearlyDiscount / 100))
    : price;
  const enabledFeatures = plan.features.filter(f => f.is_enabled);

  return (
    <Card
      className={`relative flex flex-col transition-all duration-300 hover:shadow-lg ${
        isPopular
          ? 'border-primary ring-2 ring-primary/20 shadow-md scale-[1.02]'
          : 'hover:border-primary/40'
      }`}
    >
      {/* Popular badge */}
      {isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-primary text-primary-foreground px-4 py-1 text-xs font-semibold shadow-sm">
            ✨ Most Popular
          </Badge>
        </div>
      )}

      {/* Current plan badge */}
      {isCurrent && (
        <div className="absolute -top-3 right-4 z-10">
          <Badge variant="outline" className="bg-background px-3 py-1 text-xs">
            Current Plan
          </Badge>
        </div>
      )}

      <CardHeader className={`pb-2 pt-6 bg-gradient-to-br ${meta.gradient} rounded-t-lg`}>
        <div className="flex items-center gap-2 mb-1">
          <div className={meta.accent}>{meta.icon}</div>
          <h3 className="text-lg font-bold">{plan.plan_name}</h3>
        </div>
        {plan.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{plan.description}</p>
        )}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col pt-5 space-y-4">
        {/* Pricing */}
        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight">
              {formatPrice(monthlyEquiv)}
            </span>
            <span className="text-sm text-muted-foreground">/user/mo</span>
          </div>
          {planType === 'yearly' && (
            <p className="text-xs text-primary font-medium mt-1">
              Billed annually • Save {yearlyDiscount}%
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            Up to {plan.max_users} users
          </p>
        </div>

        {/* Feature list */}
        <div className="flex-1 space-y-2 pt-2 border-t">
          {enabledFeatures.slice(0, 8).map(f => (
            <div key={f.id} className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
              <span className="text-muted-foreground">{f.feature_name}</span>
            </div>
          ))}
          {enabledFeatures.length > 8 && (
            <p className="text-xs text-muted-foreground pl-6">
              +{enabledFeatures.length - 8} more features
            </p>
          )}
        </div>

        {/* CTA */}
        <Button
          className={`w-full gap-2 mt-auto ${isPopular ? '' : 'variant-outline'}`}
          variant={isPopular ? 'default' : 'outline'}
          size="lg"
          onClick={() => onSelect(plan.plan_key)}
        >
          {isCurrent ? 'Current Plan' : 'Get Started'}
          {!isCurrent && <ArrowRight className="h-4 w-4" />}
        </Button>
      </CardContent>
    </Card>
  );
};

export default PlanCard;
