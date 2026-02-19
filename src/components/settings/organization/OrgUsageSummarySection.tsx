import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { HardDrive, Users, Brain, CreditCard, Calendar, ArrowUpRight } from 'lucide-react';

interface Props {
  settings: { storage_limit_mb?: number | null; max_users?: number | null };
  activeUsers: number;
  plan: string;
  trialDaysLeft?: number;
  isTrial?: boolean;
  aiCreditsUsed?: number;
  aiCreditsTotal?: number;
}

const PLAN_FEATURES: Record<string, { storage: string; ai: string; features: string[] }> = {
  starter: {
    storage: '5 GB',
    ai: 'Not included',
    features: ['Core CRM', 'Leads & Deals', 'Basic Reports', 'Email Notifications'],
  },
  growth: {
    storage: '20 GB',
    ai: '500 credits/month',
    features: ['Everything in Starter', 'AI Deal Coach', 'Smart Filters', 'Workflows', 'Bulk Edit', 'SLA Tracking'],
  },
  enterprise: {
    storage: 'Unlimited',
    ai: 'Unlimited',
    features: ['Everything in Growth', 'AI Command Mode', 'Revenue Guardian', 'Workload Optimizer', 'Custom Branding', 'White-Label', 'Partner Portal'],
  },
  trial: {
    storage: '2 GB',
    ai: '100 credits',
    features: ['All Growth features (limited)', '7-day trial'],
  },
};

export const OrgUsageSummarySection: React.FC<Props> = ({
  settings,
  activeUsers,
  plan,
  trialDaysLeft = 0,
  isTrial = false,
  aiCreditsUsed = 0,
  aiCreditsTotal = 500,
}) => {
  const storageLimitMb = settings.storage_limit_mb || 5120;
  const maxUsers = settings.max_users || 5;
  const usedStorageMb = 0; // Would come from storage API in production
  const storagePercent = (usedStorageMb / storageLimitMb) * 100;
  const userPercent = (activeUsers / maxUsers) * 100;
  const aiPercent = (aiCreditsUsed / aiCreditsTotal) * 100;

  const planInfo = PLAN_FEATURES[plan] || PLAN_FEATURES.starter;

  const getPlanColor = () => {
    if (plan === 'enterprise') return 'bg-purple-100 text-purple-700 border-purple-200';
    if (plan === 'growth') return 'bg-blue-100 text-blue-700 border-blue-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Plan Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Subscription Plan
            </CardTitle>
            <Badge className={`capitalize border ${getPlanColor()}`}>
              {isTrial ? 'Trial' : plan}
            </Badge>
          </div>
          <CardDescription>Current plan features and limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isTrial && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <Calendar className="h-4 w-4" />
                <span className="text-sm font-medium">{trialDaysLeft} days remaining in trial</span>
              </div>
              <button className="text-xs text-amber-700 dark:text-amber-400 underline flex items-center gap-1 hover:opacity-80">
                Upgrade now <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-lg border p-3 space-y-1">
              <p className="text-xs text-muted-foreground">Storage Included</p>
              <p className="font-semibold">{planInfo.storage}</p>
            </div>
            <div className="rounded-lg border p-3 space-y-1">
              <p className="text-xs text-muted-foreground">AI Credits</p>
              <p className="font-semibold">{planInfo.ai}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Included Features</p>
            <ul className="space-y-1">
              {planInfo.features.map(f => (
                <li key={f} className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="text-green-500">✓</span> {f}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Usage Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-primary" />
            Usage & Limits
          </CardTitle>
          <CardDescription>Real-time resource consumption against your plan limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Active Users */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>Active Users</span>
              </div>
              <span className="font-medium">{activeUsers} / {maxUsers}</span>
            </div>
            <Progress value={Math.min(userPercent, 100)} className="h-2" />
            {userPercent >= 90 && (
              <p className="text-xs text-amber-600">⚠ Approaching user limit — upgrade to add more</p>
            )}
          </div>

          {/* Storage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-muted-foreground" />
                <span>Storage Used</span>
              </div>
              <span className="font-medium">{(usedStorageMb / 1024).toFixed(1)} GB / {(storageLimitMb / 1024).toFixed(0)} GB</span>
            </div>
            <Progress value={Math.min(storagePercent, 100)} className="h-2" />
          </div>

          {/* AI Credits */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-muted-foreground" />
                <span>AI Credits (This Month)</span>
              </div>
              <span className="font-medium">{aiCreditsUsed} / {aiCreditsTotal}</span>
            </div>
            <Progress value={Math.min(aiPercent, 100)} className="h-2" />
            {aiPercent >= 80 && (
              <p className="text-xs text-amber-600">⚠ AI credits running low this month</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
