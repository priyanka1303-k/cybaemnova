import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { Brain, Zap, AlertTriangle, TrendingUp } from 'lucide-react';
import { startOfMonth, format } from 'date-fns';

interface UsageBreakdown {
  action: string;
  count: number;
  credits: number;
}

const DEFAULT_MONTHLY_LIMIT = 500;

const ACTION_LABELS: Record<string, string> = {
  prospect_discovery: 'AI Prospect Discovery',
  ai_research: 'AI Research',
  ai_pricing: 'AI Pricing Suggestion',
  ai_proposal: 'AI Proposal Generation',
  ai_coaching: 'AI Sales Coaching',
  ai_enrichment: 'AI Enrichment',
};

const AICreditsUsageCard: React.FC = () => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const [totalUsed, setTotalUsed] = useState(0);
  const [breakdown, setBreakdown] = useState<UsageBreakdown[]>([]);
  const [monthlyLimit, setMonthlyLimit] = useState(DEFAULT_MONTHLY_LIMIT);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !tenant) return;
    fetchUsage();
  }, [user, tenant]);

  const fetchUsage = async () => {
    if (!tenant) return;
    setLoading(true);
    const monthStart = startOfMonth(new Date()).toISOString();

    const { data } = await supabase
      .from('ai_credit_usage')
      .select('action_type, credits_used')
      .eq('tenant_id', tenant.id)
      .gte('created_at', monthStart);

    if (data) {
      const total = data.reduce((s, r) => s + (r.credits_used || 1), 0);
      setTotalUsed(total);

      const byAction: Record<string, { count: number; credits: number }> = {};
      data.forEach(r => {
        const key = r.action_type;
        if (!byAction[key]) byAction[key] = { count: 0, credits: 0 };
        byAction[key].count++;
        byAction[key].credits += r.credits_used || 1;
      });

      setBreakdown(
        Object.entries(byAction).map(([action, { count, credits }]) => ({ action, count, credits }))
          .sort((a, b) => b.credits - a.credits)
      );
    }

    // Check global settings for monthly limit
    const { data: settings } = await supabase
      .from('ai_global_settings')
      .select('default_monthly_credits')
      .limit(1)
      .maybeSingle();

    if (settings?.default_monthly_credits) {
      setMonthlyLimit(settings.default_monthly_credits);
    }

    setLoading(false);
  };

  const usagePercent = Math.min(100, Math.round((totalUsed / monthlyLimit) * 100));
  const isNearLimit = usagePercent >= 80;
  const isAtLimit = usagePercent >= 100;

  if (loading) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" /> AI Credits Usage
        </CardTitle>
        <CardDescription>
          {format(startOfMonth(new Date()), 'MMMM yyyy')} — {totalUsed} / {monthlyLimit} credits used
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Usage meter */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Monthly usage</span>
            <span className={isAtLimit ? 'text-destructive font-semibold' : isNearLimit ? 'text-[hsl(var(--warning))] font-medium' : ''}>
              {usagePercent}%
            </span>
          </div>
          <Progress value={usagePercent} className="h-3" />
        </div>

        {isAtLimit && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Monthly AI credit limit reached. AI features are paused until next month.
              Contact your admin to increase limits.
            </AlertDescription>
          </Alert>
        )}

        {isNearLimit && !isAtLimit && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              You've used {usagePercent}% of your monthly AI credits. Consider upgrading for more capacity.
            </AlertDescription>
          </Alert>
        )}

        {/* Breakdown */}
        {breakdown.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-sm font-medium text-muted-foreground">Usage Breakdown</p>
            {breakdown.map((item) => (
              <div key={item.action} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{ACTION_LABELS[item.action] || item.action.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{item.count} calls</Badge>
                  <span className="font-medium">{item.credits} credits</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {breakdown.length === 0 && (
          <div className="text-center py-4 text-sm text-muted-foreground">
            <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-30" />
            No AI usage this month
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AICreditsUsageCard;
