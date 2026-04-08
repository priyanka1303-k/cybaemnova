import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe } from 'lucide-react';
import { useProspectDashboard } from '@/hooks/useProspectDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const SOURCE_COLORS: string[] = [
  'bg-primary', 'bg-success', 'bg-warning', 'bg-destructive', 'bg-muted-foreground',
];

const ProspectSourceWidget: React.FC = () => {
  const { data, isLoading } = useProspectDashboard();

  if (isLoading) {
    return (
      <Card className="h-full border-border/60">
        <CardHeader className="py-2 px-3 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            Prospects by Source
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  const sources = data ? Object.entries(data.sourceCounts).sort((a, b) => b[1] - a[1]) : [];
  const total = data?.totalProspects || 0;

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          Prospects by Source
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {sources.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Globe className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No prospects yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sources.map(([source, count], idx) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={source}>
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-2">
                      <div className={cn('w-2 h-2 rounded-full', SOURCE_COLORS[idx % SOURCE_COLORS.length])} />
                      <span className="text-xs capitalize">{source.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="text-xs font-bold">{count} <span className="text-muted-foreground font-normal">({pct}%)</span></span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted/30 overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all', SOURCE_COLORS[idx % SOURCE_COLORS.length])} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProspectSourceWidget;
