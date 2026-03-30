import React, { useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ArrowUpCircle } from 'lucide-react';
import { BillingUsageMetric } from '@/hooks/useBillingUsage';
import UpgradeModal from './UpgradeModal';

interface UsageLimitBarProps {
  metric: BillingUsageMetric;
  compact?: boolean;
}

const UsageLimitBar: React.FC<UsageLimitBarProps> = ({ metric, compact = false }) => {
  const [showUpgrade, setShowUpgrade] = useState(false);

  const statusColor = metric.status === 'critical'
    ? 'text-destructive'
    : metric.status === 'warning'
      ? 'text-amber-500'
      : 'text-muted-foreground';

  const progressColor = metric.status === 'critical'
    ? '[&>div]:bg-destructive'
    : metric.status === 'warning'
      ? '[&>div]:bg-amber-500'
      : '';

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground">{metric.label}:</span>
        <span className={`font-medium ${statusColor}`}>
          {metric.current}{metric.limit ? `/${metric.limit}` : ''}
        </span>
        {metric.status === 'critical' && (
          <AlertTriangle className="h-3 w-3 text-destructive" />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{metric.label}</span>
          <div className="flex items-center gap-2">
            <span className={`text-sm ${statusColor}`}>
              {metric.current}
              {metric.limit ? ` / ${metric.limit}` : ' (Unlimited)'}
            </span>
            {metric.status !== 'ok' && (
              <Badge variant={metric.status === 'critical' ? 'destructive' : 'outline'} className="text-[10px] gap-1">
                {metric.status === 'critical' ? (
                  <><AlertTriangle className="h-2.5 w-2.5" /> Limit Reached</>
                ) : (
                  <><AlertTriangle className="h-2.5 w-2.5" /> {metric.percent}% Used</>
                )}
              </Badge>
            )}
          </div>
        </div>

        {metric.limit && (
          <Progress value={metric.percent} className={`h-2 ${progressColor}`} />
        )}

        {metric.status === 'critical' && (
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-1 gap-1.5 text-xs h-7"
            onClick={() => setShowUpgrade(true)}
          >
            <ArrowUpCircle className="h-3 w-3" />
            Upgrade to increase limit
          </Button>
        )}
      </div>

      <UpgradeModal
        open={showUpgrade}
        onOpenChange={setShowUpgrade}
        featureKey={metric.key}
        featureName={`${metric.label} Limit`}
        disableTrial
      />
    </>
  );
};

export default UsageLimitBar;
