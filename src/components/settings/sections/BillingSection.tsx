import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard, Package, Receipt, TrendingUp, CheckCircle2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import AccountDeletionCard from '@/components/settings/AccountDeletionCard';

const BillingSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Billing & Subscription</h2>
      <p className="text-sm text-muted-foreground">Plans, usage, add-ons & payment history</p>
    </div>

    {/* Plan + Usage row */}
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <CreditCard className="h-4 w-4 text-primary" />
            </div>
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-foreground">Enterprise</span>
            <CheckCircle2 className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-xs text-muted-foreground">Billed annually · Renews Jan 2027</p>
          <Button variant="outline" size="sm">Manage Plan</Button>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            Usage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Users</span>
              <span className="font-medium">14 / 20</span>
            </div>
            <Progress value={70} className="h-2" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">AI Credits</span>
              <span className="font-medium">340 / 500</span>
            </div>
            <Progress value={68} className="h-2" />
          </div>
        </CardContent>
      </Card>
    </div>

    {/* Add-ons + Payments */}
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <Package className="h-4 w-4 text-primary" />
            </div>
            Active Add-ons
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {['HR & Recruitment', 'IT Operations', 'AI Discovery'].map((a) => (
              <div key={a} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                <span className="text-sm">{a}</span>
                <span className="text-xs text-green-600 font-medium">Active</span>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full">Manage Add-ons</Button>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <Receipt className="h-4 w-4 text-primary" />
            </div>
            Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { date: 'Jan 2026', amount: '₹24,999', status: 'Paid' },
              { date: 'Dec 2025', amount: '₹24,999', status: 'Paid' },
              { date: 'Nov 2025', amount: '₹24,999', status: 'Paid' },
            ].map((p) => (
              <div key={p.date} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                <div>
                  <span className="text-sm font-medium">{p.date}</span>
                  <span className="text-xs text-muted-foreground ml-2">{p.amount}</span>
                </div>
                <span className="text-xs text-green-600 font-medium">{p.status}</span>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full">View All Invoices</Button>
        </CardContent>
      </Card>
    </div>

    <AccountDeletionCard />
  </div>
);

export default BillingSection;
