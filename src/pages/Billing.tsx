import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { CreditCard, Users, Calendar, Receipt, AlertTriangle, CheckCircle2, Loader2, ArrowRight, Percent } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import PricingComparison from '@/components/saas/PricingComparison';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { calculateMonthlyTotal, calculateYearlyTotal, YEARLY_DISCOUNT_PERCENT } from '@/lib/addonDefinitions';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  status: string;
  invoice_date: string;
  paid_at: string | null;
}

const Billing: React.FC = () => {
  const { tenant, subscription, isTrial, trialDaysLeft, isOwner, refreshTenant, loading: tenantLoading } = useTenant();
  const { enabledAddonKeys } = useFeatureAccess();
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(
    subscription?.billing_interval === 'yearly' ? 'yearly' : 'monthly'
  );

  useEffect(() => {
    if (!tenant) return;
    const fetchData = async () => {
      const [invoiceRes, memberRes] = await Promise.all([
        supabase
          .from('tenant_invoices')
          .select('*')
          .eq('tenant_id', tenant.id)
          .order('invoice_date', { ascending: false })
          .limit(20),
        supabase
          .from('tenant_memberships')
          .select('id', { count: 'exact' })
          .eq('tenant_id', tenant.id)
          .eq('is_active', true),
      ]);
      if (invoiceRes.data) setInvoices(invoiceRes.data as unknown as Invoice[]);
      setMemberCount(memberRes.count || 0);
    };
    fetchData();
  }, [tenant]);

  const users = memberCount || 1;
  const monthly = calculateMonthlyTotal(enabledAddonKeys, users);
  const yearly = calculateYearlyTotal(enabledAddonKeys, users);

  const displayTotal = billingCycle === 'yearly' ? yearly.yearlyAfterDiscount : monthly.total;
  const displayPeriod = billingCycle === 'yearly' ? '/year' : '/month';

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('saas-subscribe', {
        body: { tenantId: tenant?.id, users, billingInterval: billingCycle },
      });
      if (error || data?.error) {
        toast({ title: 'Error', description: data?.error || error?.message, variant: 'destructive' });
      } else if (data?.url) {
        window.location.href = data.url;
      } else {
        toast({ title: 'Subscription activated!' });
        refreshTenant();
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to process subscription', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  // Use subscription plan_name (kept in sync with tenants.plan by super admin) as source of truth
  const activePlanName = subscription?.plan_name || tenant?.plan || 'free';

  const statusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      trial: 'outline', active: 'default', past_due: 'destructive',
      locked: 'destructive', cancelled: 'secondary', free: 'secondary',
    };
    return <Badge variant={variants[status] || 'outline'}>{status?.toUpperCase()}</Badge>;
  };

  if (tenantLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!tenant) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Billing & Subscription</h1>
            <p className="text-muted-foreground">Manage your plan, users, and payment history</p>
          </div>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8 space-y-3">
                <AlertTriangle className="h-10 w-10 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-semibold">No Active Subscription</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Your account is not linked to an organization yet. Please register your company or contact your administrator.
                </p>
                <Button onClick={() => window.location.href = '/register'}>
                  Register Your Company
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Billing & Subscription</h1>
          <p className="text-muted-foreground">Manage your plan, users, and payment history</p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">Billing cycle:</span>
          <ToggleGroup type="single" value={billingCycle} onValueChange={(v) => v && setBillingCycle(v as 'monthly' | 'yearly')}>
            <ToggleGroupItem value="monthly" className="text-sm">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="yearly" className="text-sm">
              Yearly
              <Badge variant="secondary" className="ml-2 text-xs">Save {YEARLY_DISCOUNT_PERCENT}%</Badge>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {/* Plan Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Current Plan</CardDescription>
              <CardTitle className="flex items-center gap-2 capitalize">{activePlanName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {statusBadge(tenant.status)}
              {isTrial && <p className="text-sm text-muted-foreground">{trialDaysLeft} days remaining</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active Users</CardDescription>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />{users}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Max {tenant.max_users || tenant.user_limit} users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>{billingCycle === 'yearly' ? 'Annual Cost' : 'Monthly Cost'}</CardDescription>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                ₹{displayTotal.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {billingCycle === 'yearly' ? (
                <div className="space-y-0.5">
                  <p className="text-xs text-muted-foreground line-through">₹{yearly.yearlyBeforeDiscount.toLocaleString()}/yr</p>
                  <p className="text-xs text-[hsl(var(--success))] font-medium flex items-center gap-1">
                    <Percent className="h-3 w-3" /> You save ₹{yearly.discount.toLocaleString()} annually
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Core ₹{monthly.coreCost.toLocaleString()} + Add-ons ₹{monthly.addonCost.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Billing Cycle</CardDescription>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {subscription?.current_period_end
                  ? format(new Date(subscription.current_period_end), 'MMM dd, yyyy')
                  : 'Not started'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground capitalize">{subscription?.billing_interval || billingCycle}</p>
            </CardContent>
          </Card>
        </div>

        {/* Yearly savings highlight */}
        {billingCycle === 'yearly' && (
          <Card className="border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/5">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Percent className="h-5 w-5 text-[hsl(var(--success))]" />
                <div>
                  <p className="font-semibold">Yearly Plan — {YEARLY_DISCOUNT_PERCENT}% Discount Applied</p>
                  <p className="text-sm text-muted-foreground">
                    You save ₹{yearly.discount.toLocaleString()} per year (₹{yearly.monthlySavings.toLocaleString()}/mo equivalent)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upgrade CTA */}
        {(isTrial || tenant.status === 'locked' || tenant.status === 'past_due') && isOwner && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold">
                    {isTrial ? 'Upgrade to Paid Plan' : 'Reactivate Subscription'}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {billingCycle === 'yearly'
                      ? `₹${yearly.yearlyAfterDiscount.toLocaleString()}/year (${YEARLY_DISCOUNT_PERCENT}% off) • ${users} user${users > 1 ? 's' : ''}`
                      : `₹${monthly.total.toLocaleString()}/month • ${users} user${users > 1 ? 's' : ''}`
                    }
                  </p>
                </div>
                <Button onClick={handleSubscribe} disabled={loading}>
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {isTrial ? 'Subscribe Now' : 'Reactivate'}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5" /> Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No invoices yet</p>
            ) : (
              <div className="space-y-2">
                {invoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{inv.invoice_number}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(inv.invoice_date), 'MMM dd, yyyy')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {inv.currency === 'INR' ? '₹' : inv.currency} {inv.amount.toLocaleString()}
                      </span>
                      <Badge variant={inv.status === 'paid' ? 'default' : 'destructive'}>
                        {inv.status === 'paid' ? (
                          <><CheckCircle2 className="h-3 w-3 mr-1" />Paid</>
                        ) : (
                          <><AlertTriangle className="h-3 w-3 mr-1" />{inv.status}</>
                        )}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Plans & Add-ons Tab */}
        <Tabs defaultValue="addons" className="mt-6">
          <TabsList>
            <TabsTrigger value="addons">Plans & Add-Ons</TabsTrigger>
          </TabsList>
          <TabsContent value="addons">
            <PricingComparison userCount={users} billingCycle={billingCycle} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Billing;
