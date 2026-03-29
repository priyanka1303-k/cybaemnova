import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAffiliates, useConversions, usePayouts } from '@/hooks/useAffiliates';
import { useAuth } from '@/contexts/AuthContext';
import {
  Link2, MousePointerClick, Users, DollarSign, Copy, TrendingUp, Wallet, AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { format } from 'date-fns';

const AffiliateDashboard: React.FC = () => {
  const { user } = useAuth();
  const { affiliates } = useAffiliates();
  const { toast } = useToast();
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');

  // Find current user's affiliate account
  const myAffiliate = affiliates.find(a => a.user_id === user?.id);
  const { conversions } = useConversions(myAffiliate?.id);
  const { payouts, requestPayout } = usePayouts(myAffiliate?.id);

  const copyLink = () => {
    if (myAffiliate?.referral_link) {
      navigator.clipboard.writeText(myAffiliate.referral_link);
      toast({ title: 'Referral link copied!' });
    }
  };

  const handlePayout = () => {
    if (!myAffiliate) return;
    const amount = Number(payoutAmount);
    const available = myAffiliate.total_earnings - myAffiliate.total_paid;
    if (isNaN(amount) || amount <= 0 || amount > available) {
      toast({ title: 'Invalid amount', variant: 'destructive' });
      return;
    }
    requestPayout.mutate({
      affiliate_id: myAffiliate.id,
      amount,
      payout_method: 'bank_transfer',
    });
    setPayoutOpen(false);
    setPayoutAmount('');
  };

  if (!myAffiliate) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <Link2 className="h-12 w-12 text-muted-foreground" />
          <h2 className="text-xl font-semibold">No Affiliate Account</h2>
          <p className="text-muted-foreground text-center max-w-md">
            You don't have an affiliate account yet. Contact your administrator to get set up as an affiliate partner.
          </p>
        </div>
      </MainLayout>
    );
  }

  const availableBalance = myAffiliate.total_earnings - myAffiliate.total_paid;
  const conversionRate = myAffiliate.total_clicks > 0
    ? ((myAffiliate.total_conversions / myAffiliate.total_clicks) * 100).toFixed(1)
    : '0';

  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    suspended: 'bg-red-100 text-red-700',
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Link2 className="h-6 w-6" /> Affiliate Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Track your referrals, earnings, and payouts
            </p>
          </div>
          <Badge className={statusColors[myAffiliate.status] || ''}>{myAffiliate.status}</Badge>
        </div>

        {/* Referral Link */}
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Label className="text-xs text-muted-foreground">Your Referral Link</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input value={myAffiliate.referral_link} readOnly className="font-mono text-xs" />
                  <Button size="sm" variant="outline" onClick={copyLink}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Code</p>
                <Badge variant="secondary" className="font-mono">{myAffiliate.affiliate_code}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <MousePointerClick className="h-3.5 w-3.5" /> Clicks
              </div>
              <p className="text-2xl font-bold">{myAffiliate.total_clicks}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Users className="h-3.5 w-3.5" /> Conversions
              </div>
              <p className="text-2xl font-bold">{myAffiliate.total_conversions}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <TrendingUp className="h-3.5 w-3.5" /> Conv. Rate
              </div>
              <p className="text-2xl font-bold">{conversionRate}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <DollarSign className="h-3.5 w-3.5" /> Earnings
              </div>
              <p className="text-2xl font-bold">₹{myAffiliate.total_earnings.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Wallet className="h-3.5 w-3.5" /> Available
              </div>
              <p className="text-2xl font-bold text-primary">₹{availableBalance.toLocaleString()}</p>
              {availableBalance > 0 && (
                <Button size="sm" className="mt-2 w-full text-xs" onClick={() => setPayoutOpen(true)}>
                  Request Payout
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Conversions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Conversions</CardTitle>
            </CardHeader>
            <CardContent>
              {conversions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No conversions yet</p>
              ) : (
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {conversions.slice(0, 20).map(c => (
                    <div key={c.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{c.converted_email}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.conversion_type} • {format(new Date(c.created_at), 'dd MMM yyyy')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">₹{c.commission_amount.toLocaleString()}</p>
                        <Badge
                          variant={c.status === 'approved' ? 'default' : c.status === 'flagged' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {c.fraud_flags?.length > 0 && <AlertTriangle className="h-3 w-3 mr-1" />}
                          {c.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payouts */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payout History</CardTitle>
            </CardHeader>
            <CardContent>
              {payouts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No payouts yet</p>
              ) : (
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {payouts.map(p => (
                    <div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">₹{p.amount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.payout_method} • {format(new Date(p.requested_at), 'dd MMM yyyy')}
                        </p>
                      </div>
                      <Badge
                        variant={p.status === 'paid' ? 'default' : p.status === 'rejected' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {p.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Payout Request Dialog */}
        <Dialog open={payoutOpen} onOpenChange={setPayoutOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Payout</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Available balance: <span className="font-bold text-foreground">₹{availableBalance.toLocaleString()}</span>
              </p>
              <div>
                <Label>Amount (₹)</Label>
                <Input
                  type="number"
                  value={payoutAmount}
                  onChange={e => setPayoutAmount(e.target.value)}
                  max={availableBalance}
                  placeholder="Enter amount"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPayoutOpen(false)}>Cancel</Button>
              <Button onClick={handlePayout} disabled={requestPayout.isPending}>
                {requestPayout.isPending ? 'Requesting...' : 'Request Payout'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default AffiliateDashboard;
