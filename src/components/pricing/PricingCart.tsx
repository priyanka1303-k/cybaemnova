import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, X, ArrowRight } from 'lucide-react';
import { CartItem } from '@/hooks/useCart';

interface PricingCartProps {
  items: CartItem[];
  userCount: number;
  planType: 'monthly' | 'yearly';
  totals: {
    monthlyPerUser: number;
    monthlyTotal: number;
    yearlyTotal: number;
    yearlyMonthly: number;
    effectiveTotal: number;
    savings: number;
  };
  formatPrice: (amount: number) => string;
  currencySymbol: string;
  onRemoveAddon: (key: string) => void;
  onCheckout: () => void;
}

const PricingCart: React.FC<PricingCartProps> = ({
  items, userCount, planType, totals, formatPrice, currencySymbol, onRemoveAddon, onCheckout,
}) => {
  if (items.length === 0) return null;

  return (
    <Card className="border-primary/20 shadow-lg sticky top-4">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShoppingCart className="h-5 w-5" />
          Your Plan
          <Badge variant="secondary" className="ml-auto">{userCount} users</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map(item => (
          <div key={item.key} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span>{item.name}</span>
              {item.type === 'core' && (
                <Badge variant="outline" className="text-xs">Required</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">
                {formatPrice(item.pricePerUser)}/user
              </span>
              {item.type === 'addon' && (
                <button
                  onClick={() => onRemoveAddon(item.key)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        ))}

        <Separator />

        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Per user / month</span>
            <span>{formatPrice(totals.monthlyPerUser)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{userCount} users × {planType === 'yearly' ? '12 months' : '1 month'}</span>
            <span>
              {planType === 'yearly'
                ? formatPrice(totals.yearlyTotal)
                : formatPrice(totals.monthlyTotal)}
            </span>
          </div>
          {totals.savings > 0 && (
            <div className="flex justify-between text-green-600 text-xs">
              <span>Annual savings</span>
              <span>-{formatPrice(totals.savings)}</span>
            </div>
          )}
        </div>

        <Separator />

        <div className="flex justify-between font-bold text-lg">
          <span>Total</span>
          <div className="text-right">
            <div>{formatPrice(totals.effectiveTotal)}</div>
            <div className="text-xs font-normal text-muted-foreground">
              {planType === 'yearly' ? '/year' : '/month'}
            </div>
          </div>
        </div>

        <Button className="w-full mt-4 gap-2" size="lg" onClick={onCheckout}>
          Proceed to Checkout <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          7-day free trial included • Cancel anytime
        </p>
      </CardContent>
    </Card>
  );
};

export default PricingCart;
