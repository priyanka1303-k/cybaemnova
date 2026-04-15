import React, { useMemo } from 'react';
import { UseFormReturn } from 'react-hook-form';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Repeat, Calendar, Zap, Settings2, TrendingUp, IndianRupee } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

export const PAYMENT_TYPE_OPTIONS = [
  { value: 'one_time', label: 'One-Time', icon: Zap, description: 'Single payment' },
  { value: 'monthly', label: 'Monthly Recurring', icon: RefreshCw, description: 'Billed every month' },
  { value: 'quarterly', label: 'Quarterly Recurring', icon: Repeat, description: 'Billed every 3 months' },
  { value: 'yearly', label: 'Yearly Recurring', icon: Calendar, description: 'Billed annually' },
  { value: 'custom', label: 'Custom Frequency', icon: Settings2, description: 'User-defined billing cycle' },
] as const;

export type PaymentTypeValue = typeof PAYMENT_TYPE_OPTIONS[number]['value'];

interface PaymentTypeFieldsProps {
  form: UseFormReturn<any>;
  currency?: string;
  showCalculations?: boolean;
  prefix?: string;
}

/** Calculates derived values client-side for preview (DB trigger is authoritative) */
function calculatePreview(amount: number, paymentType: string | undefined, startDate: string | undefined, endDate: string | undefined, customCycleCount: number) {
  if (!amount || !paymentType || paymentType === 'one_time') {
    return { totalValue: amount || 0, mrr: 0, arr: 0, billingCycle: 1 };
  }

  let months = 12;
  if (startDate && endDate) {
    const s = new Date(startDate);
    const e = new Date(endDate);
    months = Math.max(1, (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()));
  }

  switch (paymentType) {
    case 'monthly':
      return { totalValue: amount * months, mrr: amount, arr: amount * 12, billingCycle: months };
    case 'quarterly': {
      const cycles = Math.max(1, Math.ceil(months / 3));
      const mrr = Math.round((amount / 3) * 100) / 100;
      return { totalValue: amount * cycles, mrr, arr: mrr * 12, billingCycle: cycles };
    }
    case 'yearly': {
      const cycles = Math.max(1, Math.ceil(months / 12));
      const mrr = Math.round((amount / 12) * 100) / 100;
      return { totalValue: amount * cycles, mrr, arr: amount, billingCycle: cycles };
    }
    case 'custom': {
      const cycles = customCycleCount || 1;
      const mrr = Math.round((amount * cycles / Math.max(months, 1)) * 100) / 100;
      return { totalValue: amount * cycles, mrr, arr: mrr * 12, billingCycle: cycles };
    }
    default:
      return { totalValue: amount, mrr: 0, arr: 0, billingCycle: 1 };
  }
}

const PaymentTypeFields: React.FC<PaymentTypeFieldsProps> = ({ form, currency = 'INR', showCalculations = true }) => {
  const paymentType = form.watch('payment_type');
  const amount = form.watch('amount');
  const startDate = form.watch('start_date');
  const endDate = form.watch('end_date');
  const customCycleCount = form.watch('custom_cycle_count') || 1;

  const isRecurring = paymentType && paymentType !== 'one_time';
  const isCustom = paymentType === 'custom';

  const preview = useMemo(
    () => calculatePreview(Number(amount) || 0, paymentType, startDate, endDate, Number(customCycleCount)),
    [amount, paymentType, startDate, endDate, customCycleCount]
  );

  return (
    <div className="space-y-4">
      {/* Payment Type Selector */}
      <FormField
        control={form.control}
        name="payment_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Payment Type</FormLabel>
            <Select onValueChange={field.onChange} value={field.value || ''}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment type" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {PAYMENT_TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{opt.label}</span>
                        <span className="text-[10px] text-muted-foreground ml-1">— {opt.description}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Dynamic date fields for recurring */}
      {isRecurring && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value || ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value || ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}

      {/* Custom cycle count */}
      {isCustom && (
        <FormField
          control={form.control}
          name="custom_cycle_count"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Number of Billing Cycles</FormLabel>
              <FormControl>
                <Input type="number" min={1} {...field} value={field.value || 1} onChange={e => field.onChange(Number(e.target.value))} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* Auto-calculated values preview */}
      {showCalculations && paymentType && Number(amount) > 0 && (
        <Card className="border-primary/20 bg-primary/[0.02]">
          <CardContent className="p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-semibold text-primary">Auto-Calculated Revenue</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Value</p>
                <p className="text-sm font-bold">{formatCurrency(preview.totalValue, currency)}</p>
              </div>
              {isRecurring && (
                <>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">MRR</p>
                    <p className="text-sm font-bold text-success">{formatCurrency(preview.mrr, currency)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">ARR</p>
                    <p className="text-sm font-bold text-primary">{formatCurrency(preview.arr, currency)}</p>
                  </div>
                </>
              )}
            </div>
            {isRecurring && (
              <p className="text-[10px] text-muted-foreground mt-1.5">
                {preview.billingCycle} billing cycle{preview.billingCycle > 1 ? 's' : ''} × {formatCurrency(Number(amount), currency)} per cycle
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PaymentTypeFields;
