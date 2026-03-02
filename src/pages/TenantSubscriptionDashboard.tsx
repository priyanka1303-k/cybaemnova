import React, { useEffect, useState } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { useSubscriptionEnforcement } from '@/hooks/useSubscriptionEnforcement';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  CreditCard, Users, Calendar, CheckCircle, XCircle, 
  Lock, ArrowUpCircle, Shield, Zap, Database, Brain, HardDrive
} from 'lucide-react';
import { format } from 'date-fns';

interface SubscriptionData {
  id: string;
  plan_name: string;
  price_per_user: number;
  currency: string;
  billing_interval: string;
  active_users: number;
  is_active: boolean;
  current_period_start: string | null;
  current_period_end: string | null;
}

const TenantSubscriptionDashboard: React.FC = () => {
  const { tenant, isTrial, trialDaysLeft, subscription } = useTenant();
  const { hasFeature, featureFlags, getRequiredPlan, planInfo, getFeatureLimit, checkUsageLimit } = useSubscriptionEnforcement();
  const [subData, setSubData] = useState<SubscriptionData | null>(null);
  const [usageLimits, setUsageLimits] = useState<Record<string, { current: number; limit: number | null }>>({});

  useEffect(() => {
    if (!tenant) return;
    const fetchSub = async () => {
      const { data } = await supabase
        .from('tenant_subscriptions')
        .select('*')
        .eq('tenant_id', tenant.id)
        .eq('is_active', true)
        .maybeSingle();
      if (data) setSubData(data as unknown as SubscriptionData);
    };
    fetchSub();
  }, [tenant]);

  // Fetch usage limits
  useEffect(() => {
    if (!tenant) return;
    const fetchUsage = async () => {
      const limitKeys = ['ai_token_limit', 'storage_limit', 'project_limit'];
      const results: Record<string, { current: number; limit: number | null }> = {};
      for (const key of limitKeys) {
        const result = await checkUsageLimit(key);
        results[key] = { current: result.current, limit: result.limit };
      }
      setUsageLimits(results);
    };
    fetchUsage();
  }, [tenant, checkUsageLimit]);

  if (!tenant) return null;

  const userUsagePercent = tenant.user_limit > 0
    ? Math.round(((subData?.active_users || 0) / tenant.user_limit) * 100) : 0;

  const activePlan = planInfo?.plan_name || subData?.plan_name || tenant.plan || 'free';
  const planLabel = activePlan.charAt(0).toUpperCase() + activePlan.slice(1);

  const statusVariant = tenant.status === 'active' ? 'default' :
    tenant.status === 'trial' ? 'secondary' : 'destructive';

  const usageBar = (key: string, label: string, icon: React.ReactNode) => {
    const u = usageLimits[key];
    if (!u) return null;
    const pct = u.limit ? Math.min(100, Math.round((u.current / u.limit) * 100)) : 0;
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5">{icon} {label}</span>
          <span className="text-muted-foreground">
            {u.current} / {u.limit ?? '∞'}
          </span>
        </div>
        {u.limit && <Progress value={pct} className="h-2" />}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Subscription</h2>
        <p className="text-muted-foreground">Manage your plan, billing, and feature access.</p>
      </div>

      {/* Plan Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{planLabel}</div>
            <Badge variant={statusVariant} className="mt-1 capitalize">{tenant.status}</Badge>
            {isTrial && (
              <p className="text-xs text-muted-foreground mt-2">
                {trialDaysLeft > 0 ? `${trialDaysLeft} days remaining` : 'Trial expired'}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {subData?.active_users || 0} / {planInfo?.max_users || tenant.user_limit}
            </div>
            <Progress value={userUsagePercent} className="h-2 mt-2" />
            <p className="text-xs text-muted-foreground mt-1">{userUsagePercent}% used</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Billing Cycle</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">
              {subData?.billing_interval || 'N/A'}
            </div>
            {subData?.current_period_end && (
              <p className="text-xs text-muted-foreground mt-2">
                Renews {format(new Date(subData.current_period_end), 'MMM dd, yyyy')}
              </p>
            )}
            {subData && (
              <p className="text-xs text-muted-foreground">
                {subData.currency} {subData.price_per_user}/user/mo
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Usage Limits */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" /> Usage & Limits
          </CardTitle>
          <CardDescription>Current usage against your plan limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {usageBar('ai_token_limit', 'AI Tokens', <Brain className="h-4 w-4 text-purple-500" />)}
          {usageBar('storage_limit', 'Storage (MB)', <HardDrive className="h-4 w-4 text-blue-500" />)}
          {usageBar('project_limit', 'Projects', <Database className="h-4 w-4 text-green-500" />)}
        </CardContent>
      </Card>

      {/* Feature Access */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Feature Access
          </CardTitle>
          <CardDescription>Features available in your current plan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {featureFlags.map(flag => {
              const available = hasFeature(flag.feature_key);
              const requiredPlan = getRequiredPlan(flag.feature_key);

              return (
                <div key={flag.feature_key} className="flex items-center justify-between p-2 rounded-lg border">
                  <div className="flex items-center gap-2">
                    {available ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className={`text-sm ${available ? '' : 'text-muted-foreground'}`}>
                      {flag.feature_name}
                    </span>
                  </div>
                  {!available && (
                    <Badge variant="outline" className="text-xs capitalize">
                      {requiredPlan}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upgrade CTA */}
      {(planInfo?.plan_key || tenant.plan) !== 'enterprise' && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex items-center justify-between py-6">
            <div className="flex items-center gap-3">
              <Zap className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-semibold">Unlock More Features</h3>
                <p className="text-sm text-muted-foreground">
                  Upgrade to access AI tools, advanced analytics, and more.
                </p>
              </div>
            </div>
            <Button className="gap-2">
              <ArrowUpCircle className="h-4 w-4" />
              View Plans
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TenantSubscriptionDashboard;
