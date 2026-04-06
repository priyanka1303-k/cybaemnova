import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard, Package, Receipt, TrendingUp } from 'lucide-react';
import AccountDeletionCard from '@/components/settings/AccountDeletionCard';

const BillingSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Billing & Subscription</h2>
      <p className="text-sm text-muted-foreground">Plans, usage, add-ons, and payment history</p>
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <CreditCard className="h-4 w-4 text-emerald-500" />
            </div>
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-foreground">Enterprise</p>
          <p className="text-xs text-muted-foreground mt-1">Active subscription</p>
        </CardContent>
      </Card>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Package className="h-4 w-4 text-blue-500" />
            </div>
            Add-ons
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Manage departmental add-ons and feature modules.
          </p>
        </CardContent>
      </Card>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Receipt className="h-4 w-4 text-amber-500" />
            </div>
            Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            View invoices and past transactions.
          </p>
        </CardContent>
      </Card>
    </div>
    <AccountDeletionCard />
  </div>
);

export default BillingSection;
