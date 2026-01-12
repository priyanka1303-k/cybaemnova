import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Phone, Star, Target, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCallingTargets } from '@/hooks/useCallingTargets';
import { cn } from '@/lib/utils';

interface CallingTargetProgressProps {
  salesExecId?: string;
  compact?: boolean;
}

export const CallingTargetProgress: React.FC<CallingTargetProgressProps> = ({
  salesExecId,
  compact = false,
}) => {
  const { targets, isLoading } = useCallingTargets(salesExecId);

  if (isLoading) {
    return (
      <Card className={cn(compact ? 'p-2' : '')}>
        <CardContent className={cn('space-y-4', compact ? 'p-2' : 'p-6')}>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-24" />
            <div className="h-2 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
        <div className="flex items-center gap-2 flex-1">
          <Phone className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            {targets.currentCalls}/{targets.dailyTarget}
          </span>
          <Progress value={targets.callsProgress} className="flex-1 h-2" />
          {targets.isTargetMet && <CheckCircle2 className="w-4 h-4 text-green-500" />}
        </div>
        <div className="flex items-center gap-2 flex-1">
          <Star className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            {targets.currentInterested}/{targets.interestedTarget}
          </span>
          <Progress 
            value={targets.interestedProgress} 
            className="flex-1 h-2" 
          />
          {targets.isInterestedTargetMet && <CheckCircle2 className="w-4 h-4 text-green-500" />}
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Target className="w-5 h-5" />
          Daily Targets
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Calls Target */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Total Calls</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold">
                {targets.currentCalls} / {targets.dailyTarget}
              </span>
              {targets.isTargetMet ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-orange-500" />
              )}
            </div>
          </div>
          <Progress 
            value={targets.callsProgress} 
            className={cn(
              'h-2',
              targets.isTargetMet && '[&>div]:bg-green-500'
            )}
          />
          <p className="text-xs text-muted-foreground">
            {targets.isTargetMet 
              ? '✓ Daily call target achieved!'
              : `${targets.dailyTarget - targets.currentCalls} more calls to reach target`
            }
          </p>
        </div>

        {/* Interested Calls Target */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              <span className="text-sm font-medium">Interested Calls</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold">
                {targets.currentInterested} / {targets.interestedTarget}
              </span>
              {targets.isInterestedTargetMet ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-orange-500" />
              )}
            </div>
          </div>
          <Progress 
            value={targets.interestedProgress} 
            className={cn(
              'h-2',
              targets.isInterestedTargetMet && '[&>div]:bg-green-500'
            )}
          />
          <p className="text-xs text-muted-foreground">
            {targets.isInterestedTargetMet 
              ? '✓ Interested calls target achieved!'
              : `${targets.interestedTarget - targets.currentInterested} more interested calls needed`
            }
          </p>
        </div>

        {/* Conversion Rate */}
        <div className="pt-2 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Today's Conversion Rate</span>
            <span className="font-bold">
              {targets.currentCalls > 0 
                ? ((targets.currentInterested / targets.currentCalls) * 100).toFixed(1)
                : 0
              }%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};