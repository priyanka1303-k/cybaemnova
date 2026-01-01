import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreditCard, Loader2, IndianRupee, Wallet } from 'lucide-react';
import { usePayments } from '@/hooks/usePayments';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/formatters';

interface PaymentDialogProps {
  closure: {
    id: string;
    business_name: string;
    amount: number;
    currency?: string;
    mobile: string;
    client_email?: string;
  };
  trigger?: React.ReactNode;
}

const PaymentDialog: React.FC<PaymentDialogProps> = ({ closure, trigger }) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(closure.amount.toString());
  const [gateway, setGateway] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { payments, getTotalPaid } = usePayments(closure.id);
  const { toast } = useToast();

  const totalPaid = getTotalPaid(closure.id);
  const remaining = closure.amount - totalPaid;

  const handlePayment = async () => {
    if (!gateway) {
      toast({ title: 'Please select a payment method', variant: 'destructive' });
      return;
    }

    const payAmount = parseInt(amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      toast({ title: 'Please enter a valid amount', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('process-payment', {
        body: {
          closure_id: closure.id,
          amount: payAmount,
          currency: closure.currency || 'INR',
          payment_gateway: gateway,
          customer_email: closure.client_email,
          customer_phone: closure.mobile,
        },
      });

      if (error) throw error;

      if (data.success) {
        if (data.demo) {
          toast({ 
            title: 'Demo Mode', 
            description: `${gateway.toUpperCase()} payment initiated (configure API keys for live payments)` 
          });
        } else if (data.upi_link) {
          // Open UPI link
          window.open(data.upi_link, '_blank');
          toast({ title: 'UPI Payment Link Generated', description: 'Complete payment in your UPI app' });
        } else if (data.payment_url) {
          // Redirect to PayPal
          window.open(data.payment_url, '_blank');
          toast({ title: 'Redirecting to PayPal' });
        } else if (data.razorpay_key) {
          // Initialize Razorpay checkout
          toast({ title: 'Razorpay order created', description: 'Complete payment in Razorpay modal' });
        }
        setOpen(false);
      } else {
        throw new Error(data.error || 'Payment failed');
      }
    } catch (error: any) {
      toast({ title: 'Payment failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-2">
            <CreditCard className="w-4 h-4" />
            Make Payment
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Make Payment</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Business</span>
              <span className="font-medium">{closure.business_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount</span>
              <span className="font-medium">{formatCurrency(closure.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid</span>
              <span className="font-medium text-green-600">{formatCurrency(totalPaid)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="text-muted-foreground">Remaining</span>
              <span className="font-bold">{formatCurrency(remaining)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Amount to Pay</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              max={remaining}
            />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setAmount(remaining.toString())}>
                Full ({formatCurrency(remaining)})
              </Button>
              <Button size="sm" variant="outline" onClick={() => setAmount((remaining / 2).toString())}>
                50%
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Payment Method</Label>
            <Select value={gateway} onValueChange={setGateway}>
              <SelectTrigger>
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upi">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4" />
                    UPI (India)
                  </div>
                </SelectItem>
                <SelectItem value="razorpay">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    Razorpay
                  </div>
                </SelectItem>
                <SelectItem value="paypal">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    PayPal
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button className="w-full" onClick={handlePayment} disabled={isProcessing}>
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              `Pay ${formatCurrency(parseInt(amount) || 0)}`
            )}
          </Button>

          {payments.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="font-medium mb-2">Payment History</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {payments.map((p) => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {p.payment_gateway.toUpperCase()} - {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    <span className={p.status === 'success' ? 'text-green-600' : 'text-yellow-600'}>
                      {formatCurrency(p.amount)} ({p.status})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentDialog;
