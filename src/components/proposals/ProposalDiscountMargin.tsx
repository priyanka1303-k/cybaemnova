import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Percent, TrendingUp, Calculator } from 'lucide-react';

interface ProposalDiscountMarginProps {
  subtotal: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  marginPercent: number | null;
  currency: string;
  onDiscountTypeChange: (type: 'fixed' | 'percent') => void;
  onDiscountValueChange: (value: number) => void;
  onMarginPercentChange: (value: number | null) => void;
}

const MAX_DISCOUNT_PERCENT = 25;

const getCurrencySymbol = (c: string) => {
  const m: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return m[c] || c;
};

const ProposalDiscountMargin: React.FC<ProposalDiscountMarginProps> = ({
  subtotal, discountType, discountValue, marginPercent, currency,
  onDiscountTypeChange, onDiscountValueChange, onMarginPercentChange,
}) => {
  const sym = getCurrencySymbol(currency);

  const calculations = useMemo(() => {
    const discountAmount = discountType === 'percent'
      ? (subtotal * discountValue / 100)
      : discountValue;
    const discountPercent = discountType === 'percent'
      ? discountValue
      : (subtotal > 0 ? (discountValue / subtotal * 100) : 0);
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const marginAmount = marginPercent ? (afterDiscount * marginPercent / 100) : null;
    const isHighDiscount = discountPercent > MAX_DISCOUNT_PERCENT;
    const isExcessiveDiscount = discountPercent > 40;

    return { discountAmount, discountPercent, afterDiscount, marginAmount, isHighDiscount, isExcessiveDiscount };
  }, [subtotal, discountType, discountValue, marginPercent]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Calculator className="h-4 w-4 text-primary" />
          Discount & Margin Control
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Discount Section */}
        <div className="border rounded-lg p-3 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Discount</p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Type</Label>
              <Select value={discountType} onValueChange={(v) => onDiscountTypeChange(v as 'fixed' | 'percent')}>
                <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">Fixed ({sym})</SelectItem>
                  <SelectItem value="percent">Percentage (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Value</Label>
              <Input
                type="number"
                className="h-8 text-sm"
                min={0}
                max={discountType === 'percent' ? 100 : subtotal}
                value={discountValue}
                onChange={e => onDiscountValueChange(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div>
              <Label className="text-xs">Discount Amount</Label>
              <div className="h-8 flex items-center text-sm font-semibold text-green-600">
                -{sym}{calculations.discountAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Discount Warnings */}
          {calculations.isExcessiveDiscount && (
            <div className="flex items-start gap-2 p-2 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-destructive">Excessive Discount — Requires Approval</p>
                <p className="text-muted-foreground">Discounts above 40% require manager approval before sending.</p>
              </div>
            </div>
          )}
          {calculations.isHighDiscount && !calculations.isExcessiveDiscount && (
            <div className="flex items-start gap-2 p-2 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-amber-700 dark:text-amber-400">High Discount Warning</p>
                <p className="text-muted-foreground">Discount exceeds {MAX_DISCOUNT_PERCENT}%. Consider reviewing pricing strategy.</p>
              </div>
            </div>
          )}
        </div>

        {/* Margin Section */}
        <div className="border rounded-lg p-3 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> Margin Tracking
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Target Margin (%)</Label>
              <Input
                type="number"
                className="h-8 text-sm"
                min={0}
                max={100}
                value={marginPercent ?? ''}
                onChange={e => onMarginPercentChange(e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="e.g. 30"
              />
            </div>
            <div>
              <Label className="text-xs">Estimated Margin</Label>
              <div className="h-8 flex items-center text-sm font-semibold">
                {calculations.marginAmount !== null ? (
                  <span className="text-primary">{sym}{calculations.marginAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-muted/50 rounded-lg p-3 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium tabular-nums">{sym}{subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
          </div>
          {calculations.discountAmount > 0 && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">
                Discount ({calculations.discountPercent.toFixed(1)}%)
              </span>
              <span className="font-medium text-green-600 tabular-nums">-{sym}{calculations.discountAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold border-t pt-1.5">
            <span>After Discount</span>
            <span className="text-primary tabular-nums">{sym}{calculations.afterDiscount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProposalDiscountMargin;
