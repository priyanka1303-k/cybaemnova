import React, { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Loader2, CreditCard, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { CartItem } from '@/hooks/useCart';
import { useTaxRules } from '@/hooks/useTaxRules';
import PaymentMethodSelector from './PaymentMethodSelector';

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  totals: {
    effectiveTotal: number;
    monthlyPerUser: number;
    savings: number;
  };
  userCount: number;
  planType: 'monthly' | 'yearly';
  countryCode: string;
  currency: string;
  currencySymbol: string;
  paymentGateway: string;
  formatPrice: (amount: number) => string;
}

const CheckoutDialog: React.FC<CheckoutDialogProps> = ({
  open, onOpenChange, items, totals, userCount, planType,
  countryCode, currency, currencySymbol, paymentGateway, formatPrice,
}) => {
  const { toast } = useToast();
  const { calculateTax, getTaxForCountry } = useTaxRules();
  const [form, setForm] = useState({
    companyName: '', companyDomain: '', adminName: '', adminEmail: '', password: '', taxId: '',
  });
  const [processing, setProcessing] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');

  const taxInfo = calculateTax(totals.effectiveTotal, countryCode);
  const taxRule = getTaxForCountry(countryCode);

  const updateField = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const handleCheckout = async () => {
    if (!form.companyName || !form.companyDomain || !form.adminName || !form.adminEmail || !form.password) {
      toast({ title: 'All fields are required', variant: 'destructive' });
      return;
    }
    if (form.password.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }

    setProcessing(true);
    try {
      const addons = items.filter(i => i.type === 'addon').map(i => ({
        key: i.key, name: i.name, pricePerUser: i.pricePerUser,
      }));

      const { data, error } = await supabase.functions.invoke('saas-checkout', {
        body: {
          country_code: countryCode,
          currency,
          plan_type: planType,
          user_count: userCount,
          selected_addons: addons,
          base_price: items.find(i => i.type === 'core')?.pricePerUser || 0,
          grand_total: totals.effectiveTotal,
          company_name: form.companyName,
          company_domain: form.companyDomain,
          admin_name: form.adminName,
          admin_email: form.adminEmail,
          password: form.password,
          payment_gateway: paymentGateway,
        },
      });

      if (error) throw error;

      if (data?.payment_url) {
        window.location.href = data.payment_url;
      } else if (data?.razorpay_order_id) {
        toast({ title: 'Razorpay order created', description: 'Complete payment in Razorpay' });
      } else if (data?.zoho_hosted_page_url) {
        window.location.href = data.zoho_hosted_page_url;
      } else {
        toast({ title: 'Checkout initiated', description: data?.message || 'Processing...' });
      }
    } catch (err: any) {
      toast({ title: 'Checkout failed', description: err.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" /> Checkout
          </DialogTitle>
          <DialogDescription>
            Complete your purchase to get started
          </DialogDescription>
        </DialogHeader>

        {/* Order Summary */}
        <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
          <h4 className="font-medium">Order Summary</h4>
          {items.map(item => (
            <div key={item.key} className="flex justify-between">
              <span>{item.name}</span>
              <span>{formatPrice(item.pricePerUser)}/user</span>
            </div>
          ))}
          <Separator />
          <div className="flex justify-between">
            <span>Subtotal ({userCount} users)</span>
            <span>{formatPrice(totals.effectiveTotal)}{planType === 'yearly' ? '/yr' : '/mo'}</span>
          </div>
          {taxInfo.taxAmount > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>{taxInfo.taxName} ({taxInfo.taxRate}%){taxRule?.is_inclusive ? ' (incl.)' : ''}</span>
              <span>{taxRule?.is_inclusive ? 'Included' : `+${formatPrice(taxInfo.taxAmount)}`}</span>
            </div>
          )}
          <div className="flex justify-between font-bold border-t pt-1">
            <span>Total</span>
            <span>{formatPrice(taxInfo.total)}{planType === 'yearly' ? '/yr' : '/mo'}</span>
          </div>
          {totals.savings > 0 && (
            <p className="text-primary text-xs">You save {formatPrice(totals.savings)}/year</p>
          )}
        </div>

        {/* Company Details */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Company Details</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Company Name</Label>
              <Input
                value={form.companyName}
                onChange={e => updateField('companyName', e.target.value)}
                placeholder="Acme Inc."
              />
            </div>
            <div>
              <Label className="text-xs">Domain</Label>
              <Input
                value={form.companyDomain}
                onChange={e => updateField('companyDomain', e.target.value)}
                placeholder="acme.com"
              />
            </div>
          </div>
        </div>

        {/* Admin Account */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Admin Account</h4>
          <div>
            <Label className="text-xs">Full Name</Label>
            <Input
              value={form.adminName}
              onChange={e => updateField('adminName', e.target.value)}
              placeholder="John Doe"
            />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input
              type="email"
              value={form.adminEmail}
              onChange={e => updateField('adminEmail', e.target.value)}
              placeholder="john@acme.com"
            />
          </div>
          <div>
            <Label className="text-xs">Password</Label>
            <Input
              type="password"
              value={form.password}
              onChange={e => updateField('password', e.target.value)}
              placeholder="Min 6 characters"
            />
          </div>
          {taxRule?.registration_required && (
            <div>
              <Label className="text-xs">{taxRule.registration_label} (optional)</Label>
              <Input
                value={form.taxId}
                onChange={e => updateField('taxId', e.target.value)}
                placeholder={taxRule.registration_label}
              />
            </div>
          )}
        </div>

        <PaymentMethodSelector
          countryCode={countryCode}
          selected={selectedPaymentMethod}
          onSelect={setSelectedPaymentMethod}
        />

        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 p-3 rounded">
          <Shield className="h-4 w-4" />
          <span>
            Paying via {paymentGateway === 'razorpay' ? 'Razorpay' : paymentGateway === 'zoho' ? 'Zoho Billing' : 'Stripe'} •
            Your tenant is created after payment confirmation
          </span>
        </div>

        <Button className="w-full" size="lg" onClick={handleCheckout} disabled={processing}>
          {processing ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
          ) : (
            `Pay ${formatPrice(totals.effectiveTotal)} ${planType === 'yearly' ? '/ year' : '/ month'}`
          )}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default CheckoutDialog;
