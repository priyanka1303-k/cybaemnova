import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useBillingUsage } from '@/hooks/useBillingUsage';
import { useFeatureTrials } from '@/hooks/useFeatureTrials';
import { Loader2, BarChart3, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import UsageLimitBar from './UsageLimitBar';

const UsageLimitsDashboard: React.FC = () => {
  const { metrics, loading } = useBillingUsage();
  const { trials } = useFeatureTrials();

  const activeTrials = trials.filter(t => new Date(t.expires_at).getTime() > Date.now());

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Usage Limits */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-primary" />
            Usage & Limits
          </CardTitle>
          <CardDescription>Current usage against your plan limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {metrics.filter(m => m.limit !== null || m.current > 0).map(metric => (
            <UsageLimitBar key={metric.key} metric={metric} />
          ))}
          {metrics.filter(m => m.limit !== null || m.current > 0).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No usage data available</p>
          )}
        </CardContent>
      </Card>

      {/* Active Trials */}
      {activeTrials.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-amber-500" />
              Active Trials
            </CardTitle>
            <CardDescription>Features you're currently trying</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeTrials.map(trial => {
              const daysLeft = Math.max(0, Math.ceil((new Date(trial.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
              return (
                <div key={trial.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                  <div>
                    <span className="text-sm font-medium capitalize">
                      {trial.feature_key.replace(/_/g, ' ')}
                    </span>
                    {trial.addon_key && (
                      <Badge variant="outline" className="ml-2 text-[10px] capitalize">{trial.addon_key.replace(/_/g, ' ')}</Badge>
                    )}
                  </div>
                  <Badge
                    variant={daysLeft <= 2 ? 'destructive' : 'outline'}
                    className="gap-1 text-xs"
                  >
                    <Clock className="h-3 w-3" />
                    {daysLeft}d left
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default UsageLimitsDashboard;
