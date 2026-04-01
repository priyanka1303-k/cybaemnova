import React from 'react';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { CreditCard, Smartphone, Building, Apple } from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  'credit-card': CreditCard,
  'smartphone': Smartphone,
  'building': Building,
  'landmark': Building,
  'apple': Apple,
  'zoho': CreditCard,
};

interface PaymentMethodSelectorProps {
  countryCode: string;
  selected: string;
  onSelect: (methodKey: string) => void;
}

const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  countryCode, selected, onSelect,
}) => {
  const { methods, loading } = usePaymentMethods(countryCode);

  if (loading) return <div className="text-sm text-muted-foreground">Loading payment methods...</div>;
  if (methods.length === 0) return null;

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Payment Method</Label>
      <RadioGroup value={selected} onValueChange={onSelect} className="space-y-2">
        {methods.map((m) => {
          const Icon = iconMap[m.icon] || CreditCard;
          return (
            <div
              key={m.method_key}
              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                selected === m.method_key
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30'
              }`}
              onClick={() => onSelect(m.method_key)}
            >
              <RadioGroupItem value={m.method_key} id={m.method_key} />
              <Icon className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor={m.method_key} className="cursor-pointer flex-1 text-sm">
                {m.method_name}
              </Label>
              <span className="text-xs text-muted-foreground capitalize">{m.gateway}</span>
            </div>
          );
        })}
      </RadioGroup>
    </div>
  );
};

export default PaymentMethodSelector;
