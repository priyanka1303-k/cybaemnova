import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useCurrencyExchange } from '@/hooks/useCurrencyExchange';
import { Globe, ArrowRightLeft, RefreshCw } from 'lucide-react';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

interface ProposalMultiCurrencyProps {
  currency: string;
  baseCurrency: string;
  amount: number;
  exchangeRate: number | null;
  onCurrencyChange: (currency: string) => void;
  onBaseCurrencyChange: (currency: string) => void;
  onExchangeRateChange: (rate: number) => void;
}

const ProposalMultiCurrency: React.FC<ProposalMultiCurrencyProps> = ({
  currency, baseCurrency, amount, exchangeRate,
  onCurrencyChange, onBaseCurrencyChange, onExchangeRateChange,
}) => {
  const { getRate, isLoading } = useCurrencyExchange();

  const autoRate = useMemo(() => {
    if (currency === baseCurrency) return 1;
    return getRate(baseCurrency, currency);
  }, [currency, baseCurrency, getRate]);

  const effectiveRate = exchangeRate || autoRate || 1;
  const baseAmount = currency === baseCurrency ? amount : amount / effectiveRate;
  const convertedAmount = currency === baseCurrency ? amount : amount;

  const handleCurrencyChange = (newCurrency: string) => {
    onCurrencyChange(newCurrency);
    const rate = getRate(baseCurrency, newCurrency);
    if (rate) onExchangeRateChange(rate);
  };

  const getSymbol = (code: string) => CURRENCIES.find(c => c.code === code)?.symbol || code;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          Multi-Currency
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Base Currency</Label>
            <Select value={baseCurrency} onValueChange={onBaseCurrencyChange}>
              <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(c => (
                  <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code} — {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Proposal Currency</Label>
            <Select value={currency} onValueChange={handleCurrencyChange}>
              <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(c => (
                  <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code} — {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {currency !== baseCurrency && (
          <>
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <ArrowRightLeft className="h-4 w-4 text-primary shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">1 {baseCurrency} =</span>
                  <Input
                    type="number"
                    className="h-7 w-24 text-xs"
                    value={effectiveRate}
                    onChange={e => onExchangeRateChange(parseFloat(e.target.value) || 1)}
                    step="0.01"
                    min={0.001}
                  />
                  <span className="text-xs font-medium">{currency}</span>
                </div>
                {autoRate && (
                  <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                    <RefreshCw className="h-2.5 w-2.5" />
                    System rate: {autoRate.toFixed(4)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="border rounded-lg p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Base Amount</p>
                <p className="text-lg font-bold text-foreground">
                  {getSymbol(baseCurrency)}{baseAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="border-2 border-primary/20 rounded-lg p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Proposal Amount</p>
                <p className="text-lg font-bold text-primary">
                  {getSymbol(currency)}{convertedAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </>
        )}

        {currency === baseCurrency && (
          <div className="flex items-center gap-2 p-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="text-[10px]">Same Currency</Badge>
            <span>No conversion needed</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProposalMultiCurrency;
