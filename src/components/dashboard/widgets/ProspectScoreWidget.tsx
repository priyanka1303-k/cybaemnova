import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Flame } from 'lucide-react';
import { useProspectDashboard } from '@/hooks/useProspectDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ProspectScoreWidget: React.FC = () => {
  const { data, isLoading } = useProspectDashboard();

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" />
            Prospect Scores
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  const total = data ? data.hotCount + data.warmCount + data.coldCount + data.unscored : 0;

  const segments = [
    { label: 'Hot', count: data?.hotCount || 0, color: 'bg-destructive', textColor: 'text-destructive', pct: total > 0 ? Math.round(((data?.hotCount || 0) / total) * 100) : 0 },
    { label: 'Warm', count: data?.warmCount || 0, color: 'bg-warning', textColor: 'text-warning', pct: total > 0 ? Math.round(((data?.warmCount || 0) / total) * 100) : 0 },
    { label: 'Cold', count: data?.coldCount || 0, color: 'bg-primary', textColor: 'text-primary', pct: total > 0 ? Math.round(((data?.coldCount || 0) / total) * 100) : 0 },
  ];

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5" />
          Hot / Warm / Cold
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Flame className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No scored prospects</p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Stacked bar */}
            <div className="flex h-3 rounded-full overflow-hidden bg-muted/30">
              {segments.filter(s => s.count > 0).map(s => (
                <div key={s.label} className={cn('h-full transition-all', s.color)} style={{ width: `${s.pct}%` }} />
              ))}
            </div>
            {/* Legend */}
            <div className="flex justify-between">
              {segments.map(s => (
                <div key={s.label} className="text-center">
                  <p className={cn('text-sm font-bold', s.textColor)}>{s.count}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label} ({s.pct}%)</p>
                </div>
              ))}
            </div>
            {data?.unscored ? (
              <p className="text-[10px] text-muted-foreground text-center">{data.unscored} unscored</p>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProspectScoreWidget;
